package com.example.demo.dto;

import com.example.demo.entity.DeliveryAgent;

public record AgentDTO(Long id, String name, String email, String phone, String vehicle, boolean active,
                       boolean hasAccount, long activeDeliveries) {

    public static AgentDTO from(DeliveryAgent a, long activeDeliveries) {
        return new AgentDTO(a.getId(), a.getName(), a.getEmail(), a.getPhone(), a.getVehicle(), a.isActive(),
                a.getUser() != null, activeDeliveries);
    }
}
