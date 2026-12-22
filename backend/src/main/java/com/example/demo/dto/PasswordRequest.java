package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** currentPassword is required when a user changes their own password, ignored for admin resets. */
public record PasswordRequest(
        String currentPassword,
        @NotBlank(message = "New password is required") @Size(min = 8, max = 72, message = "Password must be 8-72 characters") String newPassword) {
}
