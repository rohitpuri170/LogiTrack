package com.example.demo.service;

import com.example.demo.dto.*;

public interface AuthService {

    MessageResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    UserDTO me();

    UserDTO updateProfile(ProfileUpdateRequest request);

    void changePassword(PasswordRequest request);
}
