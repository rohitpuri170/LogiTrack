package com.example.demo.repository;

import com.example.demo.entity.Shipment;
import com.example.demo.entity.ShipmentStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ShipmentRepository extends JpaRepository<Shipment, Long>, JpaSpecificationExecutor<Shipment> {

    Optional<Shipment> findByTrackingNumber(String trackingNumber);

    boolean existsByTrackingNumber(String trackingNumber);

    long countByCustomerId(Long customerId);

    long countByCurrentWarehouseId(Long warehouseId);

    long countByStatus(ShipmentStatus status);

    @Query("select s.status, count(s) from Shipment s group by s.status")
    List<Object[]> countGroupedByStatus();

    @Query("select s.origin, count(s) from Shipment s where s.origin is not null group by s.origin order by count(s) desc")
    List<Object[]> topOrigins(Pageable pageable);

    @Query("select s.destination, count(s) from Shipment s where s.destination is not null group by s.destination order by count(s) desc")
    List<Object[]> topDestinations(Pageable pageable);
}
