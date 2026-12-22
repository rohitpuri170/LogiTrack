package com.example.demo.service;

import com.example.demo.dto.DashboardStats;
import com.example.demo.entity.DeliveryStatus;
import com.example.demo.entity.Role;
import com.example.demo.entity.ShipmentStatus;
import com.example.demo.repository.CustomerRepository;
import com.example.demo.repository.DeliveryAgentRepository;
import com.example.demo.repository.DeliveryRepository;
import com.example.demo.repository.WarehouseRepository;
import com.example.demo.security.CurrentUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class DashboardService {

    private final ShipmentService shipmentService;
    private final CustomerRepository customers;
    private final DeliveryAgentRepository agents;
    private final WarehouseRepository warehouses;
    private final DeliveryRepository deliveries;
    private final CurrentUser currentUser;

    public DashboardService(ShipmentService shipmentService, CustomerRepository customers, DeliveryAgentRepository agents,
                            WarehouseRepository warehouses, DeliveryRepository deliveries, CurrentUser currentUser) {
        this.shipmentService = shipmentService;
        this.customers = customers;
        this.agents = agents;
        this.warehouses = warehouses;
        this.deliveries = deliveries;
        this.currentUser = currentUser;
    }

    /** Shipment figures are scoped to the caller (customers see only their own); org-wide counts are admin-only. */
    @Transactional(readOnly = true)
    public DashboardStats stats() {
        boolean admin = currentUser.require().getRole() == Role.ROLE_ADMIN;
        Map<ShipmentStatus, Long> counts = shipmentService.countByStatus();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        counts.forEach((k, v) -> byStatus.put(k.name(), v));
        long total = counts.values().stream().mapToLong(Long::longValue).sum();

        var recent = shipmentService.getAllShipments(null, null, null, PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "id"))).getContent();
        var monthly = shipmentService.monthlyActivity(6);

        return new DashboardStats(total, byStatus, recent, monthly,
                admin ? customers.count() : null,
                admin ? agents.count() : null,
                admin ? warehouses.count() : null,
                admin ? deliveries.countByStatus(DeliveryStatus.ASSIGNED) + deliveries.countByStatus(DeliveryStatus.IN_PROGRESS) : null);
    }
}
