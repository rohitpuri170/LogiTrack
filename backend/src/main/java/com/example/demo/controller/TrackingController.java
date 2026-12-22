package com.example.demo.controller;

import com.example.demo.dto.TrackingResponse;
import com.example.demo.service.ShipmentService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public tracking by tracking number. Exposes status and events only, never customer names or notes. */
@RestController
@RequestMapping("/api/track")
public class TrackingController {

    private final ShipmentService shipmentService;

    public TrackingController(ShipmentService shipmentService) {
        this.shipmentService = shipmentService;
    }

    @GetMapping("/{trackingNumber}")
    public TrackingResponse track(@PathVariable String trackingNumber) {
        return shipmentService.publicTracking(trackingNumber);
    }
}
