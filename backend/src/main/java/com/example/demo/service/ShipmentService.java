package com.example.demo.service;

import com.example.demo.dto.*;
import com.example.demo.entity.Shipment;
import com.example.demo.entity.ShipmentStatus;
import com.example.demo.entity.Warehouse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;

public interface ShipmentService {

    ShipmentDTO createShipment(CreateShipmentRequest request);

    Page<ShipmentDTO> getAllShipments(String q, ShipmentStatus status, Long customerId, Pageable pageable);

    ShipmentDTO getShipmentById(Long id);

    ShipmentDTO updateShipment(Long id, UpdateShipmentRequest request);

    ShipmentDTO updateStatus(Long id, ShipmentStatus status, String note, Long warehouseId);

    void deleteShipment(Long id);

    ShipmentDTO getShipmentByTrackingNumber(String trackingNumber);

    List<HistoryDTO> getShipmentHistory(Long id);

    Page<ShipmentDTO> searchBySender(String senderName, Pageable pageable);

    /** field is one of: sender, receiver, origin, destination. Returns at most 200 rows. */
    List<ShipmentDTO> searchByField(String field, String value);

    TrackingResponse publicTracking(String trackingNumber);

    Map<ShipmentStatus, Long> countByStatus();

    List<DashboardStats.MonthlyPoint> monthlyActivity(int months);

    /** Validated status change + history + customer notification. Used by delivery workflow; performs no role check. */
    void applyStatusChange(Shipment shipment, ShipmentStatus next, String note, Warehouse warehouse);
}
