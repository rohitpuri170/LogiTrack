package com.example.demo.repository;

import com.example.demo.entity.Shipment;
import com.example.demo.entity.ShipmentHistory;
import com.example.demo.entity.ShipmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ShipmentHistoryRepository extends JpaRepository<ShipmentHistory, Long> {

    List<ShipmentHistory> findByShipmentOrderByUpdatedAtAscIdAsc(Shipment shipment);

    List<ShipmentHistory> findByStatusAndUpdatedAtAfter(ShipmentStatus status, LocalDateTime after);

    void deleteByShipment(Shipment shipment);
}
