package com.example.demo.controller;

import com.example.demo.dto.*;
import com.example.demo.entity.Role;
import com.example.demo.service.UserService;
import com.example.demo.util.Specs;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private static final Set<String> SORT = Set.of("id", "fullName", "email", "role", "createdAt");

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    public Page<UserDTO> list(@RequestParam(required = false) String q,
                              @RequestParam(required = false) Role role,
                              @RequestParam(required = false) Boolean enabled,
                              @RequestParam(defaultValue = "0") int page,
                              @RequestParam(defaultValue = "10") int size,
                              @RequestParam(defaultValue = "id") String sortBy,
                              @RequestParam(defaultValue = "asc") String direction) {
        return service.list(q, role, enabled, Specs.page(page, size, sortBy, direction, SORT));
    }

    @GetMapping("/{id}")
    public UserDTO get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<UserDTO> create(@Valid @RequestBody UserCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public UserDTO update(@PathVariable Long id, @Valid @RequestBody UserUpdateRequest request) {
        return service.update(id, request);
    }

    @PutMapping("/{id}/password")
    public MessageResponse resetPassword(@PathVariable Long id, @Valid @RequestBody PasswordRequest request) {
        service.resetPassword(id, request);
        return new MessageResponse("Password reset");
    }
}
