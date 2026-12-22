package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record WarehouseRequest(
        @NotBlank(message = "Name is required") @Size(max = 120) String name,
        @NotBlank(message = "City is required") @Size(max = 120) String city,
        @Size(max = 255) String address,
        @Positive(message = "Capacity must be positive") Integer capacity,
        Boolean active) {
}
