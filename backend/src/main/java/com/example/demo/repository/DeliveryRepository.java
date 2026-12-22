package com.example.demo.repository;

import com.example.demo.entity.Delivery;
import com.example.demo.entity.DeliveryAgent;
import com.example.demo.entity.DeliveryStatus;
import com.example.demo.entity.Shipment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface DeliveryRepository extends JpaRepository<Delivery, Long>, JpaSpecificationExecutor<Delivery> {

    Optional<Delivery> findByShipment(Shipment shipment);

    void deleteByShipment(Shipment shipment);

    long countByAgentAndStatusIn(DeliveryAgent agent, List<DeliveryStatus> statuses);

    long countByAgent(DeliveryAgent agent);

    long countByStatus(DeliveryStatus status);

    @Query("select d.agent.id, d.agent.name, d.status, count(d) from Delivery d group by d.agent.id, d.agent.name, d.status")
    List<Object[]> countGroupedByAgentAndStatus();
}
