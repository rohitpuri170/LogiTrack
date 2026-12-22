package com.example.demo.dto;

import com.example.demo.entity.Delivery;
import com.example.demo.entity.DeliveryStatus;
import com.example.demo.entity.ShipmentStatus;

import java.time.LocalDateTime;

public record DeliveryDTO(Long id, Long shipmentId, String trackingNumber, String receiverName, String origin,
                          String destination, ShipmentStatus shipmentStatus, Long agentId, String agentName,
                          DeliveryStatus status, String notes, LocalDateTime assignedAt, LocalDateTime completedAt) {

    public static DeliveryDTO from(Delivery d) {
        var s = d.getShipment();
        var a = d.getAgent();
        return new DeliveryDTO(d.getId(), s.getId(), s.getTrackingNumber(), s.getReceiverName(), s.getOrigin(),
                s.getDestination(), s.getStatus(), a.getId(), a.getName(), d.getStatus(), d.getNotes(),
                d.getAssignedAt(), d.getCompletedAt());
    }
}
