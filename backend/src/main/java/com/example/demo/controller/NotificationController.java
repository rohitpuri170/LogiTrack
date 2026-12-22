package com.example.demo.controller;

import com.example.demo.dto.MessageResponse;
import com.example.demo.dto.NotificationDTO;
import com.example.demo.security.CurrentUser;
import com.example.demo.service.NotificationService;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;
    private final CurrentUser currentUser;

    public NotificationController(NotificationService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping
    public Page<NotificationDTO> list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.list(currentUser.require(), page, size);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", service.unreadCount(currentUser.require()));
    }

    @PutMapping("/{id}/read")
    public MessageResponse markRead(@PathVariable Long id) {
        service.markSeen(currentUser.require(), id);
        return new MessageResponse("Marked as read");
    }

    @PutMapping("/read-all")
    public MessageResponse markAllRead() {
        service.markAllSeen(currentUser.require());
        return new MessageResponse("All notifications marked as read");
    }
}
