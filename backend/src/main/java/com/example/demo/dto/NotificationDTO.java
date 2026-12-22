
package com.example.demo.dto;

import com.example.demo.entity.Notification;
import com.example.demo.entity.NotificationType;

import java.time.LocalDateTime;

public record NotificationDTO(
        Long id,
        NotificationType type,
        String message,
        String trackingNumber,
        boolean shipmentAvailable,
        boolean seen,
        LocalDateTime createdAt
) {

    public static NotificationDTO from(Notification n, boolean shipmentAvailable) {
        return new NotificationDTO(
                n.getId(),
                n.getType(),
                n.getMessage(),
                n.getTrackingNumber(),
                shipmentAvailable,
                n.isSeen(),
                n.getCreatedAt()
        );
    }
}
