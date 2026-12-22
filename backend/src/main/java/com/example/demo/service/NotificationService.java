
package com.example.demo.service;

import com.example.demo.dto.NotificationDTO;
import com.example.demo.entity.Notification;
import com.example.demo.entity.NotificationType;
import com.example.demo.entity.User;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.NotificationRepository;
import com.example.demo.repository.ShipmentRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final ShipmentRepository shipmentRepository;

    public NotificationService(
            NotificationRepository repository,
            ShipmentRepository shipmentRepository) {
        this.repository = repository;
        this.shipmentRepository = shipmentRepository;
    }

    /** Joins the caller's transaction, so a notification is only stored if the business change commits. */
    @Transactional
    public void notifyUser(User user, NotificationType type, String message, String trackingNumber) {
        if (user == null) return;

        repository.save(Notification.builder()
                .user(user)
                .type(type)
                .message(message)
                .trackingNumber(trackingNumber)
                .seen(false)
                .createdAt(LocalDateTime.now())
                .build());
    }

    @Transactional(readOnly = true)
    public Page<NotificationDTO> list(User user, int page, int size) {
        return repository.findByUserOrderByCreatedAtDescIdDesc(
                user,
                PageRequest.of(
                        Math.max(page, 0),
                        Math.min(Math.max(size, 1), 50)
                )
        ).map(notification -> {
            String trackingNumber = notification.getTrackingNumber();

            boolean shipmentAvailable = trackingNumber != null
                    && shipmentRepository.existsByTrackingNumber(trackingNumber);

            return NotificationDTO.from(notification, shipmentAvailable);
        });
    }

    @Transactional(readOnly = true)
    public long unreadCount(User user) {
        return repository.countByUserAndSeenFalse(user);
    }

    @Transactional
    public void markSeen(User user, Long id) {
        Notification n = repository.findById(id)
                .filter(x -> x.getUser().getId().equals(user.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));

        n.setSeen(true);
        repository.save(n);
    }

    @Transactional
    public int markAllSeen(User user) {
        return repository.markAllSeen(user);
    }
}
