package com.example.demo.dto;

import com.example.demo.entity.ShipmentStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Public tracking view: deliberately excludes names, descriptions and internal notes. */
public record TrackingResponse(
        String trackingNumber,
        ShipmentStatus status,
        String origin,
        String destination,
        LocalDate estimatedDelivery,
        LocalDateTime createdAt,
        List<Event> events) {

    public record Event(ShipmentStatus status, LocalDateTime timestamp) {
    }
}
