package com.example.demo.dto;

import com.example.demo.entity.Warehouse;

public record WarehouseResponse(Long id, String name, String city, String address, Integer capacity,
                                boolean active, long shipmentCount) {

    public static WarehouseResponse from(Warehouse w, long shipmentCount) {
        return new WarehouseResponse(w.getId(), w.getName(), w.getCity(), w.getAddress(), w.getCapacity(),
                w.isActive(), shipmentCount);
    }
}
