package com.example.demo.service.impl;

import com.example.demo.dto.*;
import com.example.demo.entity.*;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.*;
import com.example.demo.security.CurrentUser;
import com.example.demo.service.NotificationService;
import com.example.demo.service.ShipmentService;
import com.example.demo.util.Specs;
import com.example.demo.util.TrackingIdGenerator;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

@Service
public class ShipmentServiceImpl implements ShipmentService {

    private static final Map<String, String> SEARCH_FIELDS = Map.of(
            "sender", "senderName", "receiver", "receiverName", "origin", "origin", "destination", "destination");

    private final ShipmentRepository shipmentRepository;
    private final ShipmentHistoryRepository historyRepository;
    private final DeliveryRepository deliveryRepository;
    private final CustomerRepository customerRepository;
    private final WarehouseRepository warehouseRepository;
    private final NotificationService notifications;
    private final CurrentUser currentUser;

    public ShipmentServiceImpl(ShipmentRepository shipmentRepository, ShipmentHistoryRepository historyRepository,
                               DeliveryRepository deliveryRepository, CustomerRepository customerRepository,
                               WarehouseRepository warehouseRepository, NotificationService notifications,
                               CurrentUser currentUser) {
        this.shipmentRepository = shipmentRepository;
        this.historyRepository = historyRepository;
        this.deliveryRepository = deliveryRepository;
        this.customerRepository = customerRepository;
        this.warehouseRepository = warehouseRepository;
        this.notifications = notifications;
        this.currentUser = currentUser;
    }

    // ---------------------------------------------------------------- create / update / delete

    @Override
    @Transactional
    public ShipmentDTO createShipment(CreateShipmentRequest r) {
        Shipment shipment = Shipment.builder()
                .trackingNumber(resolveTrackingNumber(r.trackingNumber()))
                .senderName(r.senderName().trim())
                .receiverName(r.receiverName().trim())
                .origin(r.origin().trim())
                .destination(r.destination().trim())
                .status(ShipmentStatus.CREATED)
                .estimatedDelivery(r.estimatedDelivery())
                .weightKg(r.weightKg())
                .description(r.description())
                .customer(findCustomer(r.customerId()))
                .currentWarehouse(findWarehouse(r.warehouseId()))
                .build();
        Shipment saved = shipmentRepository.save(shipment);
        recordHistory(saved, ShipmentStatus.CREATED, "Shipment created");
        notifyCustomer(saved, "Shipment " + saved.getTrackingNumber() + " has been created");
        return toDto(saved);
    }

    @Override
    @Transactional
    public ShipmentDTO updateShipment(Long id, UpdateShipmentRequest r) {
        Shipment shipment = findById(id);
        String trackingNumber = normalize(r.trackingNumber());
        if (!trackingNumber.equals(shipment.getTrackingNumber()) && shipmentRepository.existsByTrackingNumber(trackingNumber)) {
            throw new DuplicateResourceException("Tracking number already exists: " + trackingNumber);
        }
        shipment.setTrackingNumber(trackingNumber);
        shipment.setSenderName(r.senderName().trim());
        shipment.setReceiverName(r.receiverName().trim());
        shipment.setOrigin(r.origin().trim());
        shipment.setDestination(r.destination().trim());
        shipment.setEstimatedDelivery(r.estimatedDelivery());
        shipment.setWeightKg(r.weightKg());
        shipment.setDescription(r.description());
        shipment.setCustomer(findCustomer(r.customerId()));
        shipment.setCurrentWarehouse(findWarehouse(r.warehouseId()));
        if (r.status() != null && r.status() != shipment.getStatus()) {
            applyStatusChange(shipment, r.status(), null, shipment.getCurrentWarehouse());
        }
        return toDto(shipmentRepository.save(shipment));
    }

    @Override
    @Transactional
    public ShipmentDTO updateStatus(Long id, ShipmentStatus status, String note, Long warehouseId) {
        Shipment shipment = findById(id);
        applyStatusChange(shipment, status, note, warehouseId == null ? null : findWarehouse(warehouseId));
        return toDto(shipment);
    }


@Override
@Transactional
public void applyStatusChange(Shipment shipment, ShipmentStatus next, String note, Warehouse warehouse) {
    ShipmentStatus current = shipment.getStatus() == null
            ? ShipmentStatus.CREATED
            : shipment.getStatus();

    if (current == next) {
        throw new BadRequestException("Shipment is already " + next);
    }

    if (!current.canTransitionTo(next)) {
        throw new BadRequestException("Cannot change status from " + current + " to " + next
                + (current.allowedNext().isEmpty()
                ? " (final status)"
                : ". Allowed: " + current.allowedNext()));
    }

    if (warehouse != null) {
        shipment.setCurrentWarehouse(warehouse);
    }

    if (next == ShipmentStatus.OUT_FOR_DELIVERY
            || next == ShipmentStatus.DELIVERED
            || next == ShipmentStatus.CANCELLED) {
        shipment.setCurrentWarehouse(null);
    }

    shipment.setStatus(next);
    shipmentRepository.save(shipment);

    // Synchronize associated Delivery status
    deliveryRepository.findByShipment(shipment).ifPresent(delivery -> {
        switch (next) {
            case OUT_FOR_DELIVERY -> {
                delivery.setStatus(DeliveryStatus.IN_PROGRESS);
                delivery.setCompletedAt(null);
            }
            case DELIVERED -> {
                delivery.setStatus(DeliveryStatus.COMPLETED);

                if (delivery.getCompletedAt() == null) {
                    delivery.setCompletedAt(LocalDateTime.now());
                }
            }
            case FAILED_DELIVERY -> {
                delivery.setStatus(DeliveryStatus.FAILED);
                delivery.setCompletedAt(null);
            }
            default -> {
                // No Delivery status change required
            }
        }

        deliveryRepository.save(delivery);
    });

    recordHistory(shipment, next, note);

    notifyCustomer(shipment,
            "Shipment " + shipment.getTrackingNumber()
                    + " is now " + next.name().replace('_', ' ').toLowerCase());
}


    @Override
    @Transactional
    public void deleteShipment(Long id) {
        Shipment shipment = findById(id);
        deliveryRepository.deleteByShipment(shipment);
        historyRepository.deleteByShipment(shipment);
        shipmentRepository.delete(shipment);
    }

    // ---------------------------------------------------------------- queries

    @Override
    @Transactional(readOnly = true)
    public Page<ShipmentDTO> getAllShipments(String q, ShipmentStatus status, Long customerId, Pageable pageable) {
        Specification<Shipment> spec = Specification.<Shipment>where(scope())
.and(Specs.<Shipment>search(
        q,
        "trackingNumber",
        "senderName",
        "receiverName",
        "origin",
        "destination",
        "description"
))                .and(Specs.<Shipment>eq("status", status));
        if (customerId != null) {
            spec = spec.and((root, cq, cb) -> cb.equal(root.get("customer").get("id"), customerId));
        }
        return shipmentRepository.findAll(spec, pageable).map(this::toDto);
    }

    @Override
    @Transactional(readOnly = true)
    public ShipmentDTO getShipmentById(Long id) {
        Shipment shipment = findById(id);
        assertAccess(shipment, "Shipment not found with id " + id);
        return toDto(shipment);
    }

    @Override
    @Transactional(readOnly = true)
    public ShipmentDTO getShipmentByTrackingNumber(String trackingNumber) {
        Shipment shipment = findByTracking(trackingNumber);
        assertAccess(shipment, "Shipment not found with tracking number " + trackingNumber);
        return toDto(shipment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<HistoryDTO> getShipmentHistory(Long id) {
        Shipment shipment = findById(id);
        assertAccess(shipment, "Shipment not found with id " + id);
        boolean customerView = currentUser.require().getRole() == Role.ROLE_CUSTOMER;
        return historyRepository.findByShipmentOrderByUpdatedAtAscIdAsc(shipment).stream()
                .map(h -> customerView ? new HistoryDTO(h.getId(), h.getStatus(), h.getNote(), null, h.getUpdatedAt()) : HistoryDTO.from(h))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ShipmentDTO> searchBySender(String senderName, Pageable pageable) {
        Specification<Shipment> spec = Specification.<Shipment>where(scope()).and(Specs.<Shipment>search(senderName, "senderName"));
        return shipmentRepository.findAll(spec, pageable).map(this::toDto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ShipmentDTO> searchByField(String field, String value) {
        String column = SEARCH_FIELDS.get(field);
        if (column == null) {
            throw new BadRequestException("Unknown search field. Allowed: " + SEARCH_FIELDS.keySet());
        }
        Specification<Shipment> spec = Specification.<Shipment>where(scope()).and(Specs.<Shipment>search(value, column));
        return shipmentRepository.findAll(spec, PageRequest.of(0, 200, Sort.by("id"))).map(this::toDto).getContent();
    }

    @Override
    @Transactional(readOnly = true)
    public TrackingResponse publicTracking(String trackingNumber) {
        Shipment s = findByTracking(trackingNumber);
        List<TrackingResponse.Event> events = historyRepository.findByShipmentOrderByUpdatedAtAscIdAsc(s).stream()
                .map(h -> new TrackingResponse.Event(h.getStatus(), h.getUpdatedAt())).toList();
        return new TrackingResponse(s.getTrackingNumber(), s.getStatus(), s.getOrigin(), s.getDestination(),
                s.getEstimatedDelivery(), s.getCreatedAt(), events);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<ShipmentStatus, Long> countByStatus() {
        Map<ShipmentStatus, Long> result = new EnumMap<>(ShipmentStatus.class);
        Specification<Shipment> scope = scope();
        for (ShipmentStatus status : ShipmentStatus.values()) {
            result.put(status, shipmentRepository.count(Specification.<Shipment>where(scope).and(Specs.<Shipment>eq("status", status))));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DashboardStats.MonthlyPoint> monthlyActivity(int months) {
        YearMonth first = YearMonth.now().minusMonths(months - 1L);
        LocalDateTime from = first.atDay(1).atStartOfDay();
        Map<YearMonth, long[]> buckets = new LinkedHashMap<>();
        for (int i = 0; i < months; i++) buckets.put(first.plusMonths(i), new long[2]);

        Specification<Shipment> spec = Specification.<Shipment>where(scope())
                .and((root, cq, cb) -> cb.greaterThanOrEqualTo(root.<LocalDateTime>get("createdAt"), from));
        shipmentRepository.findAll(spec).forEach(s -> {
            long[] b = buckets.get(YearMonth.from(s.getCreatedAt()));
            if (b != null) b[0]++;
        });
        historyRepository.findByStatusAndUpdatedAtAfter(ShipmentStatus.DELIVERED, from).stream()
                .filter(h -> canSee(h.getShipment()))
                .forEach(h -> {
                    long[] b = buckets.get(YearMonth.from(h.getUpdatedAt()));
                    if (b != null) b[1]++;
                });
        return buckets.entrySet().stream()
                .map(e -> new DashboardStats.MonthlyPoint(e.getKey().toString(), e.getValue()[0], e.getValue()[1])).toList();
    }

    // ---------------------------------------------------------------- helpers

    private Shipment findById(Long id) {
        return shipmentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Shipment not found with id " + id));
    }

    private Shipment findByTracking(String trackingNumber) {
        return shipmentRepository.findByTrackingNumber(normalize(trackingNumber))
                .orElseThrow(() -> new ResourceNotFoundException("Shipment not found with tracking number " + trackingNumber));
    }

    private Customer findCustomer(Long id) {
        if (id == null) return null;
        return customerRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Customer not found with id " + id));
    }

    private Warehouse findWarehouse(Long id) {
        if (id == null) return null;
        Warehouse w = warehouseRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id " + id));
        if (!w.isActive()) throw new BadRequestException("Warehouse " + w.getName() + " is not active");
        return w;
    }

    private static String normalize(String trackingNumber) {
        return trackingNumber == null ? "" : trackingNumber.trim().toUpperCase();
    }

    private String resolveTrackingNumber(String requested) {
        if (requested != null && !requested.isBlank()) {
            String tn = normalize(requested);
            if (shipmentRepository.existsByTrackingNumber(tn)) {
                throw new DuplicateResourceException("Tracking number already exists: " + tn);
            }
            return tn;
        }
        for (int attempt = 0; attempt < 10; attempt++) {
            String generated = TrackingIdGenerator.generate();
            if (!shipmentRepository.existsByTrackingNumber(generated)) return generated;
        }
        throw new IllegalStateException("Could not generate a unique tracking number");
    }

    private void recordHistory(Shipment shipment, ShipmentStatus status, String note) {
        String actor = currentUser.get().map(User::getEmail).orElse("system");
        historyRepository.save(ShipmentHistory.builder().shipment(shipment).status(status).note(note)
                .updatedBy(actor).updatedAt(LocalDateTime.now()).build());
    }

    private void notifyCustomer(Shipment shipment, String message) {
        Customer c = shipment.getCustomer();
        if (c != null && c.getUser() != null) {
            notifications.notifyUser(c.getUser(), NotificationType.SHIPMENT_STATUS, message, shipment.getTrackingNumber());
        }
    }

    /** Row-level scope: admins see everything, customers only their own shipments, everyone else nothing. */
    private Specification<Shipment> scope() {
        User me = currentUser.require();
        return switch (me.getRole()) {
            case ROLE_ADMIN -> null;
            case ROLE_CUSTOMER -> (root, cq, cb) -> cb.equal(root.get("customer").get("user").get("id"), me.getId());
            default -> (root, cq, cb) -> cb.disjunction();
        };
    }

    private boolean canSee(Shipment s) {
        User me = currentUser.require();
        return switch (me.getRole()) {
            case ROLE_ADMIN -> true;
            case ROLE_CUSTOMER -> s.getCustomer() != null && s.getCustomer().getUser() != null
                    && s.getCustomer().getUser().getId().equals(me.getId());
            default -> false;
        };
    }

    private void assertAccess(Shipment s, String notFoundMessage) {
        if (!canSee(s)) throw new ResourceNotFoundException(notFoundMessage);
    }

    private ShipmentDTO toDto(Shipment s) {
        return ShipmentDTO.builder()
                .id(s.getId()).trackingNumber(s.getTrackingNumber()).senderName(s.getSenderName())
                .receiverName(s.getReceiverName()).origin(s.getOrigin()).destination(s.getDestination())
                .status(s.getStatus()).createdAt(s.getCreatedAt()).estimatedDelivery(s.getEstimatedDelivery())
                .weightKg(s.getWeightKg()).description(s.getDescription())
                .customerId(s.getCustomer() == null ? null : s.getCustomer().getId())
                .customerName(s.getCustomer() == null ? null : s.getCustomer().getName())
                .warehouseId(s.getCurrentWarehouse() == null ? null : s.getCurrentWarehouse().getId())
                .warehouseName(s.getCurrentWarehouse() == null ? null : s.getCurrentWarehouse().getName())
                .build();
    }
}
