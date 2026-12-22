package com.example.demo.service;

import com.example.demo.dto.WarehouseRequest;
import com.example.demo.dto.WarehouseResponse;
import com.example.demo.entity.Warehouse;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.ShipmentRepository;
import com.example.demo.repository.WarehouseRepository;
import com.example.demo.util.Specs;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WarehouseService {

    private final WarehouseRepository warehouses;
    private final ShipmentRepository shipments;

    public WarehouseService(WarehouseRepository warehouses, ShipmentRepository shipments) {
        this.warehouses = warehouses;
        this.shipments = shipments;
    }

    @Transactional(readOnly = true)
    public Page<WarehouseResponse> list(String q, Boolean active, Pageable pageable) {
        Specification<Warehouse> spec = Specification.<Warehouse>where(Specs.<Warehouse>search(q, "name", "city", "address"))
                .and(Specs.<Warehouse>eq("active", active));
        return warehouses.findAll(spec, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public WarehouseResponse get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public WarehouseResponse create(WarehouseRequest r) {
        if (warehouses.existsByNameIgnoreCase(r.name().trim())) {
            throw new DuplicateResourceException("A warehouse with this name already exists");
        }
        Warehouse w = Warehouse.builder().name(r.name().trim()).city(r.city().trim()).address(r.address())
                .capacity(r.capacity()).active(r.active() == null || r.active()).build();
        return toDto(warehouses.save(w));
    }

    @Transactional
    public WarehouseResponse update(Long id, WarehouseRequest r) {
        Warehouse w = find(id);
        String name = r.name().trim();
        if (!name.equalsIgnoreCase(w.getName()) && warehouses.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("A warehouse with this name already exists");
        }
        w.setName(name);
        w.setCity(r.city().trim());
        w.setAddress(r.address());
        w.setCapacity(r.capacity());
        if (r.active() != null) w.setActive(r.active());
        return toDto(warehouses.save(w));
    }

    @Transactional
    public void delete(Long id) {
        Warehouse w = find(id);
        if (shipments.countByCurrentWarehouseId(id) > 0) {
            throw new BadRequestException("Warehouse currently holds shipments and cannot be deleted");
        }
        warehouses.delete(w);
    }

    private Warehouse find(Long id) {
        return warehouses.findById(id).orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id " + id));
    }

    private WarehouseResponse toDto(Warehouse w) {
        return WarehouseResponse.from(w, shipments.countByCurrentWarehouseId(w.getId()));
    }
}
