package com.example.demo.controller;

import com.example.demo.dto.AssignDeliveryRequest;
import com.example.demo.dto.DeliveryDTO;
import com.example.demo.dto.DeliveryStatusRequest;
import com.example.demo.entity.DeliveryStatus;
import com.example.demo.service.DeliveryService;
import com.example.demo.util.Specs;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

/** Admins manage all deliveries; delivery agents see and update only the ones assigned to them. */
@RestController
@RequestMapping("/api/deliveries")
@PreAuthorize("hasAnyRole('ADMIN','DELIVERY_AGENT')")
public class DeliveryController {

    private static final Set<String> SORT = Set.of("id", "status", "assignedAt", "completedAt");

    private final DeliveryService service;

    public DeliveryController(DeliveryService service) {
        this.service = service;
    }

    @GetMapping
    public Page<DeliveryDTO> list(@RequestParam(required = false) String q,
                                  @RequestParam(required = false) DeliveryStatus status,
                                  @RequestParam(required = false) Long agentId,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "10") int size,
                                  @RequestParam(defaultValue = "id") String sortBy,
                                  @RequestParam(defaultValue = "desc") String direction) {
        return service.list(q, status, agentId, Specs.page(page, size, sortBy, direction, SORT));
    }

    @GetMapping("/{id}")
    public DeliveryDTO get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DeliveryDTO> assign(@Valid @RequestBody AssignDeliveryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.assign(request));
    }

    @PutMapping("/{id}/status")
    public DeliveryDTO updateStatus(@PathVariable Long id, @Valid @RequestBody DeliveryStatusRequest request) {
        return service.updateStatus(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> unassign(@PathVariable Long id) {
        service.unassign(id);
        return ResponseEntity.noContent().build();
    }
}
