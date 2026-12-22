package com.example.demo.service;

import com.example.demo.dto.ReportSummary;
import com.example.demo.entity.DeliveryStatus;
import com.example.demo.entity.Shipment;
import com.example.demo.entity.ShipmentStatus;
import com.example.demo.repository.DeliveryRepository;
import com.example.demo.repository.ShipmentRepository;
import com.example.demo.repository.WarehouseRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class ReportService {

    private static final int CSV_ROW_LIMIT = 50_000;

    private final ShipmentRepository shipments;
    private final DeliveryRepository deliveries;
    private final WarehouseRepository warehouses;

    public ReportService(ShipmentRepository shipments, DeliveryRepository deliveries, WarehouseRepository warehouses) {
        this.shipments = shipments;
        this.deliveries = deliveries;
        this.warehouses = warehouses;
    }

    @Transactional(readOnly = true)
    public ReportSummary summary() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (ShipmentStatus s : ShipmentStatus.values()) byStatus.put(s.name(), 0L);
        shipments.countGroupedByStatus().forEach(row -> byStatus.put(((ShipmentStatus) row[0]).name(), (Long) row[1]));
        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();

        long completed = deliveries.countByStatus(DeliveryStatus.COMPLETED);
        long failed = deliveries.countByStatus(DeliveryStatus.FAILED);
        Double successRate = completed + failed == 0 ? null
                : BigDecimal.valueOf(completed * 100.0 / (completed + failed)).setScale(1, RoundingMode.HALF_UP).doubleValue();

        var top = PageRequest.of(0, 5);
        var origins = shipments.topOrigins(top).stream().map(r -> new ReportSummary.LabelCount((String) r[0], (Long) r[1])).toList();
        var destinations = shipments.topDestinations(top).stream().map(r -> new ReportSummary.LabelCount((String) r[0], (Long) r[1])).toList();

        Map<Long, long[]> perAgent = new LinkedHashMap<>();
        Map<Long, String> names = new HashMap<>();
        for (Object[] row : deliveries.countGroupedByAgentAndStatus()) {
            Long agentId = (Long) row[0];
            names.put(agentId, (String) row[1]);
            long[] c = perAgent.computeIfAbsent(agentId, k -> new long[3]);
            switch ((DeliveryStatus) row[2]) {
                case COMPLETED -> c[0] += (Long) row[3];
                case FAILED -> c[1] += (Long) row[3];
                default -> c[2] += (Long) row[3];
            }
        }
        var agentPerformance = perAgent.entrySet().stream()
                .map(e -> new ReportSummary.AgentPerformance(e.getKey(), names.get(e.getKey()), e.getValue()[0], e.getValue()[1], e.getValue()[2]))
                .toList();

        var load = warehouses.findAll(Sort.by("name")).stream()
                .map(w -> new ReportSummary.WarehouseLoad(w.getId(), w.getName(), w.getCity(), w.getCapacity(),
                        shipments.countByCurrentWarehouseId(w.getId())))
                .toList();

        return new ReportSummary(total, successRate, byStatus, origins, destinations, agentPerformance, load);
    }

    /** CSV export of shipments (UTF-8 with BOM so Excel opens it correctly). */
    @Transactional(readOnly = true)
    public String shipmentsCsv() {
        StringBuilder sb = new StringBuilder("\uFEFF");
        sb.append("Tracking Number,Sender,Receiver,Origin,Destination,Status,Customer,Warehouse,Weight (kg),Created,Estimated Delivery\n");
        for (Shipment s : shipments.findAll(PageRequest.of(0, CSV_ROW_LIMIT, Sort.by("id"))).getContent()) {
            sb.append(String.join(",",
                    cell(s.getTrackingNumber()), cell(s.getSenderName()), cell(s.getReceiverName()), cell(s.getOrigin()),
                    cell(s.getDestination()), cell(s.getStatus()),
                    cell(s.getCustomer() == null ? null : s.getCustomer().getName()),
                    cell(s.getCurrentWarehouse() == null ? null : s.getCurrentWarehouse().getName()),
                    cell(s.getWeightKg()), cell(s.getCreatedAt()), cell(s.getEstimatedDelivery()))).append('\n');
        }
        return sb.toString();
    }

    /** Quotes values and neutralises spreadsheet formula injection. */
    static String cell(Object value) {
        if (value == null) return "";
        String s = value.toString();
        if (!s.isEmpty() && "=+-@\t\r".indexOf(s.charAt(0)) >= 0) s = "'" + s;
        if (s.contains(",") || s.contains("\"") || s.contains("\n") || s.contains("\r")) {
            s = "\"" + s.replace("\"", "\"\"") + "\"";
        }
        return s;
    }
}
