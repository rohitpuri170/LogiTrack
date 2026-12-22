package com.example.demo.controller;

import com.example.demo.dto.WarehouseRequest;
import com.example.demo.dto.WarehouseResponse;
import com.example.demo.service.WarehouseService;
import com.example.demo.util.Specs;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

@RestController
@RequestMapping("/api/warehouses")
@PreAuthorize("hasRole('ADMIN')")
public class WarehouseController {

    private static final Set<String> SORT = Set.of("id", "name", "city", "capacity", "active");

    private final WarehouseService service;

    public WarehouseController(WarehouseService service) {
        this.service = service;
    }

    @GetMapping
    public Page<WarehouseResponse> list(@RequestParam(required = false) String q,
                                        @RequestParam(required = false) Boolean active,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "10") int size,
                                        @RequestParam(defaultValue = "name") String sortBy,
                                        @RequestParam(defaultValue = "asc") String direction) {
        return service.list(q, active, Specs.page(page, size, sortBy, direction, SORT));
    }

    @GetMapping("/{id}")
    public WarehouseResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<WarehouseResponse> create(@Valid @RequestBody WarehouseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public WarehouseResponse update(@PathVariable Long id, @Valid @RequestBody WarehouseRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
