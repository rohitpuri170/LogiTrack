package com.example.demo.dto;

import com.example.demo.entity.Role;

public record AuthResponse(String token, String email, String fullName, Role role) {
}
