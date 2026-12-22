package com.example.demo.dto;

import java.util.List;
import java.util.Map;

/** Counts for totals/customers/agents/warehouses/deliveries are null for roles that may not see them. */
public record DashboardStats(
        long totalShipments,
        Map<String, Long> byStatus,
        List<ShipmentDTO> recentShipments,
        List<MonthlyPoint> monthlyActivity,
        Long totalCustomers,
        Long totalAgents,
        Long totalWarehouses,
        Long activeDeliveries) {

    public record MonthlyPoint(String month, long created, long delivered) {
    }
}
