package com.example.demo.dto;

import com.example.demo.entity.Role;
import com.example.demo.entity.User;

import java.time.LocalDateTime;

public record UserDTO(Long id, String fullName, String email, Role role, boolean enabled, LocalDateTime createdAt) {

    public static UserDTO from(User u) {
        return new UserDTO(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), u.isEnabled(), u.getCreatedAt());
    }
}
