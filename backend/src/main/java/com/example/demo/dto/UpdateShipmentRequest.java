package com.example.demo.dto;

import com.example.demo.entity.ShipmentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Optional status: when it differs from the current one it goes through the same transition rules and history as the status endpoint. */
public record UpdateShipmentRequest(
        @NotBlank(message = "Tracking number is required") @Size(max = 40) @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Tracking number may only contain letters, digits and hyphens") String trackingNumber,
        @NotBlank(message = "Sender name is required") @Size(max = 120) String senderName,
        @NotBlank(message = "Receiver name is required") @Size(max = 120) String receiverName,
        @NotBlank(message = "Origin is required") @Size(max = 120) String origin,
        @NotBlank(message = "Destination is required") @Size(max = 120) String destination,
        ShipmentStatus status,
        Long customerId,
        Long warehouseId,
        LocalDate estimatedDelivery,
        @Positive(message = "Weight must be positive") Double weightKg,
        @Size(max = 1000) String description) {
}
