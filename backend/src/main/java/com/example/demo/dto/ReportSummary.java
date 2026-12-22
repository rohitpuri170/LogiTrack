package com.example.demo.dto;

import java.util.List;
import java.util.Map;

public record ReportSummary(
        long totalShipments,
        Double deliverySuccessRate,
        Map<String, Long> byStatus,
        List<LabelCount> topOrigins,
        List<LabelCount> topDestinations,
        List<AgentPerformance> agentPerformance,
        List<WarehouseLoad> warehouseLoad) {

    public record LabelCount(String label, long count) {
    }

    public record AgentPerformance(Long agentId, String name, long completed, long failed, long inProgress) {
    }

    public record WarehouseLoad(Long id, String name, String city, Integer capacity, long shipments) {
    }
}
