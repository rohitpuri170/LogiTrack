package com.example.demo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CustomerRequest(
        @NotBlank(message = "Name is required") @Size(max = 120) String name,
        @Email(message = "Invalid email") String email,
        @Size(max = 40) String phone,
        @Size(max = 120) String company,
        @Size(max = 255) String address) {
}
