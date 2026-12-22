package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** trackingNumber is optional: when blank the server generates a unique one. */
public record CreateShipmentRequest(
        @Size(max = 40) @Pattern(regexp = "^[A-Za-z0-9-]*$", message = "Tracking number may only contain letters, digits and hyphens") String trackingNumber,
        @NotBlank(message = "Sender name is required") @Size(max = 120) String senderName,
        @NotBlank(message = "Receiver name is required") @Size(max = 120) String receiverName,
        @NotBlank(message = "Origin is required") @Size(max = 120) String origin,
        @NotBlank(message = "Destination is required") @Size(max = 120) String destination,
        Long customerId,
        Long warehouseId,
        LocalDate estimatedDelivery,
        @Positive(message = "Weight must be positive") Double weightKg,
        @Size(max = 1000) String description) {
}
