package com.example.demo.controller;

import com.example.demo.dto.*;
import com.example.demo.entity.ShipmentStatus;
import com.example.demo.service.ShipmentService;
import com.example.demo.util.Specs;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

/** Reads are open to admins and customers (customers only see their own shipments); writes are admin-only. */
@RestController
@RequestMapping("/api/shipments")
@PreAuthorize("hasAnyRole('ADMIN','CUSTOMER')")
public class ShipmentController {

    private static final Set<String> SORT = Set.of("id", "trackingNumber", "senderName", "receiverName",
            "origin", "destination", "status", "createdAt", "estimatedDelivery");

    private final ShipmentService shipmentService;

    public ShipmentController(ShipmentService shipmentService) {
        this.shipmentService = shipmentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ShipmentDTO> create(@Valid @RequestBody CreateShipmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(shipmentService.createShipment(request));
    }

    @GetMapping
    public Page<ShipmentDTO> list(@RequestParam(required = false) String q,
                                  @RequestParam(required = false) ShipmentStatus status,
                                  @RequestParam(required = false) Long customerId,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "10") int size,
                                  @RequestParam(defaultValue = "id") String sortBy,
                                  @RequestParam(defaultValue = "desc") String direction) {
        return shipmentService.getAllShipments(q, status, customerId, Specs.page(page, size, sortBy, direction, SORT));
    }

    @GetMapping("/search")
    public Page<ShipmentDTO> searchBySender(@RequestParam String senderName,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "10") int size,
                                            @RequestParam(defaultValue = "id") String sortBy,
                                            @RequestParam(defaultValue = "asc") String direction) {
        return shipmentService.searchBySender(senderName, Specs.page(page, size, sortBy, direction, SORT));
    }

    @GetMapping("/search/sender")
    public List<ShipmentDTO> bySender(@RequestParam String name) {
        return shipmentService.searchByField("sender", name);
    }

    @GetMapping("/search/receiver")
    public List<ShipmentDTO> byReceiver(@RequestParam String name) {
        return shipmentService.searchByField("receiver", name);
    }

    @GetMapping("/search/origin")
    public List<ShipmentDTO> byOrigin(@RequestParam String city) {
        return shipmentService.searchByField("origin", city);
    }

    @GetMapping("/search/destination")
    public List<ShipmentDTO> byDestination(@RequestParam String city) {
        return shipmentService.searchByField("destination", city);
    }

    @GetMapping("/tracking/{trackingNumber}")
    public ShipmentDTO byTrackingNumber(@PathVariable String trackingNumber) {
        return shipmentService.getShipmentByTrackingNumber(trackingNumber);
    }

    @GetMapping("/{id}")
    public ShipmentDTO get(@PathVariable Long id) {
        return shipmentService.getShipmentById(id);
    }

    @GetMapping("/{id}/history")
    public List<HistoryDTO> history(@PathVariable Long id) {
        return shipmentService.getShipmentHistory(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ShipmentDTO update(@PathVariable Long id, @Valid @RequestBody UpdateShipmentRequest request) {
        return shipmentService.updateShipment(id, request);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ShipmentDTO updateStatus(@PathVariable Long id, @RequestParam ShipmentStatus status,
                                    @RequestParam(required = false) String note,
                                    @RequestParam(required = false) Long warehouseId) {
        return shipmentService.updateStatus(id, status, note, warehouseId);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        shipmentService.deleteShipment(id);
        return ResponseEntity.noContent().build();
    }
}
