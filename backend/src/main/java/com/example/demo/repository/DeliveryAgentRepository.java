package com.example.demo.repository;

import com.example.demo.entity.DeliveryAgent;
import com.example.demo.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface DeliveryAgentRepository extends JpaRepository<DeliveryAgent, Long>, JpaSpecificationExecutor<DeliveryAgent> {

    Optional<DeliveryAgent> findByEmailIgnoreCase(String email);

    Optional<DeliveryAgent> findByUser(User user);
}
