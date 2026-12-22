package com.example.demo.service;

import com.example.demo.dto.AssignDeliveryRequest;
import com.example.demo.dto.DeliveryDTO;
import com.example.demo.dto.DeliveryStatusRequest;
import com.example.demo.entity.*;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.DeliveryAgentRepository;
import com.example.demo.repository.DeliveryRepository;
import com.example.demo.repository.ShipmentRepository;
import com.example.demo.security.CurrentUser;
import com.example.demo.util.Specs;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Set;

/**
 * Delivery workflow. Delivery status changes drive the shipment status through
 * ShipmentService, so shipment history stays accurate:
 * IN_PROGRESS -> OUT_FOR_DELIVERY, COMPLETED -> DELIVERED, FAILED -> FAILED_DELIVERY.
 */
@Service
public class DeliveryService {

    private final DeliveryRepository deliveries;
    private final ShipmentRepository shipments;
    private final DeliveryAgentRepository agents;
    private final ShipmentService shipmentService;
    private final NotificationService notifications;
    private final CurrentUser currentUser;

    public DeliveryService(DeliveryRepository deliveries, ShipmentRepository shipments, DeliveryAgentRepository agents,
                           ShipmentService shipmentService, NotificationService notifications, CurrentUser currentUser) {
        this.deliveries = deliveries;
        this.shipments = shipments;
        this.agents = agents;
        this.shipmentService = shipmentService;
        this.notifications = notifications;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public Page<DeliveryDTO> list(String q, DeliveryStatus status, Long agentId, Pageable pageable) {
        User me = currentUser.require();
        Specification<Delivery> spec = Specification.<Delivery>where(Specs.<Delivery>eq("status", status));
        if (me.getRole() == Role.ROLE_DELIVERY_AGENT) {
            spec = spec.and((root, cq, cb) -> cb.equal(root.get("agent").get("user").get("id"), me.getId()));
        } else if (agentId != null) {
            spec = spec.and((root, cq, cb) -> cb.equal(root.get("agent").get("id"), agentId));
        }
        if (q != null && !q.isBlank()) {
            String pattern = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, cq, cb) -> cb.or(
                    cb.like(cb.lower(root.get("shipment").get("trackingNumber")), pattern),
                    cb.like(cb.lower(root.get("shipment").get("receiverName")), pattern)));
        }
        return deliveries.findAll(spec, pageable).map(DeliveryDTO::from);
    }

    @Transactional(readOnly = true)
    public DeliveryDTO get(Long id) {
        Delivery d = find(id);
        assertAccess(d);
        return DeliveryDTO.from(d);
    }

    @Transactional
    public DeliveryDTO assign(AssignDeliveryRequest r) {
        Shipment shipment = shipments.findById(r.shipmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Shipment not found with id " + r.shipmentId()));
        DeliveryAgent agent = agents.findById(r.agentId())
                .orElseThrow(() -> new ResourceNotFoundException("Agent not found with id " + r.agentId()));
        if (!agent.isActive()) throw new BadRequestException("Agent " + agent.getName() + " is not active");
        if (shipment.getStatus() == ShipmentStatus.DELIVERED || shipment.getStatus() == ShipmentStatus.CANCELLED) {
            throw new BadRequestException("Shipment is " + shipment.getStatus() + " and cannot be assigned");
        }
        Delivery delivery = deliveries.findByShipment(shipment).orElse(null);
        if (delivery == null) {
            delivery = Delivery.builder().shipment(shipment).build();
        } else if (delivery.getStatus() == DeliveryStatus.COMPLETED) {
            throw new BadRequestException("Delivery is already completed");
        }
        delivery.setAgent(agent);
        delivery.setStatus(DeliveryStatus.ASSIGNED);
        delivery.setNotes(r.notes());
        delivery.setAssignedAt(LocalDateTime.now());
        delivery.setCompletedAt(null);
        Delivery saved = deliveries.save(delivery);
        notifications.notifyUser(agent.getUser(), NotificationType.DELIVERY_ASSIGNED,
                "New delivery assigned: " + shipment.getTrackingNumber(), shipment.getTrackingNumber());
        return DeliveryDTO.from(saved);
    }

    @Transactional
    public DeliveryDTO updateStatus(Long id, DeliveryStatusRequest r) {
        Delivery d = find(id);
        assertAccess(d);
        DeliveryStatus next = r.status();
        if (!allowedNext(d.getStatus()).contains(next)) {
            throw new BadRequestException("Cannot change delivery from " + d.getStatus() + " to " + next
                    + ". Allowed: " + allowedNext(d.getStatus()));
        }
        String note = r.notes() == null || r.notes().isBlank() ? null : r.notes().trim();
        Shipment shipment = d.getShipment();
        switch (next) {
            case IN_PROGRESS -> {
                if (shipment.getStatus() != ShipmentStatus.OUT_FOR_DELIVERY) {
                    shipmentService.applyStatusChange(shipment, ShipmentStatus.OUT_FOR_DELIVERY, note, null);
                }
            }
            case COMPLETED -> {
                shipmentService.applyStatusChange(shipment, ShipmentStatus.DELIVERED, note, null);
                d.setCompletedAt(LocalDateTime.now());
            }
            case FAILED -> shipmentService.applyStatusChange(shipment, ShipmentStatus.FAILED_DELIVERY, note, null);
            default -> throw new BadRequestException("Unsupported status " + next);
        }
        d.setStatus(next);
        if (note != null) d.setNotes(note);
        return DeliveryDTO.from(deliveries.save(d));
    }

    /** Only deliveries that have not started can be removed. */
    @Transactional
    public void unassign(Long id) {
        Delivery d = find(id);
        if (d.getStatus() != DeliveryStatus.ASSIGNED) {
            throw new BadRequestException("Only deliveries that have not started can be unassigned");
        }
        deliveries.delete(d);
    }

    private static Set<DeliveryStatus> allowedNext(DeliveryStatus current) {
        return switch (current) {
            case ASSIGNED -> EnumSet.of(DeliveryStatus.IN_PROGRESS);
            case IN_PROGRESS -> EnumSet.of(DeliveryStatus.COMPLETED, DeliveryStatus.FAILED);
            case FAILED -> EnumSet.of(DeliveryStatus.IN_PROGRESS);
            case COMPLETED -> EnumSet.noneOf(DeliveryStatus.class);
        };
    }

    private Delivery find(Long id) {
        return deliveries.findById(id).orElseThrow(() -> new ResourceNotFoundException("Delivery not found with id " + id));
    }

    /** Admins see all; an agent only their own deliveries (404 otherwise, to avoid leaking existence). */
    private void assertAccess(Delivery d) {
        User me = currentUser.require();
        if (me.getRole() == Role.ROLE_ADMIN) return;
        boolean own = me.getRole() == Role.ROLE_DELIVERY_AGENT && d.getAgent().getUser() != null
                && d.getAgent().getUser().getId().equals(me.getId());
        if (!own) throw new ResourceNotFoundException("Delivery not found with id " + d.getId());
    }
}
