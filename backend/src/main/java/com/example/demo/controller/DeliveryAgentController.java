package com.example.demo.controller;

import com.example.demo.dto.AgentDTO;
import com.example.demo.dto.AgentRequest;
import com.example.demo.service.DeliveryAgentService;
import com.example.demo.util.Specs;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

@RestController
@RequestMapping("/api/agents")
@PreAuthorize("hasRole('ADMIN')")
public class DeliveryAgentController {

    private static final Set<String> SORT = Set.of("id", "name", "email", "vehicle", "active", "createdAt");

    private final DeliveryAgentService service;

    public DeliveryAgentController(DeliveryAgentService service) {
        this.service = service;
    }

    @GetMapping
    public Page<AgentDTO> list(@RequestParam(required = false) String q,
                               @RequestParam(required = false) Boolean active,
                               @RequestParam(defaultValue = "0") int page,
                               @RequestParam(defaultValue = "10") int size,
                               @RequestParam(defaultValue = "id") String sortBy,
                               @RequestParam(defaultValue = "desc") String direction) {
        return service.list(q, active, Specs.page(page, size, sortBy, direction, SORT));
    }

    @GetMapping("/{id}")
    public AgentDTO get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<AgentDTO> create(@Valid @RequestBody AgentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public AgentDTO update(@PathVariable Long id, @Valid @RequestBody AgentRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
