package com.example.demo.dto;

import com.example.demo.entity.ShipmentHistory;
import com.example.demo.entity.ShipmentStatus;

import java.time.LocalDateTime;

public record HistoryDTO(Long id, ShipmentStatus status, String note, String updatedBy, LocalDateTime updatedAt) {

    public static HistoryDTO from(ShipmentHistory h) {
        return new HistoryDTO(h.getId(), h.getStatus(), h.getNote(), h.getUpdatedBy(), h.getUpdatedAt());
    }
}
