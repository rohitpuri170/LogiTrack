package com.example.demo.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AssignDeliveryRequest(
        @NotNull(message = "Shipment is required") Long shipmentId,
        @NotNull(message = "Agent is required") Long agentId,
        @Size(max = 1000) String notes) {
}
