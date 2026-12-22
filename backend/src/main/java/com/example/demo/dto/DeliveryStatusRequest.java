package com.example.demo.dto;

import com.example.demo.entity.DeliveryStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DeliveryStatusRequest(
        @NotNull(message = "Status is required") DeliveryStatus status,
        @Size(max = 1000) String notes) {
}
