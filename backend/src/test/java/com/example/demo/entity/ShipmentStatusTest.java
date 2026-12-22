package com.example.demo.entity;

import org.junit.jupiter.api.Test;

import static com.example.demo.entity.ShipmentStatus.*;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ShipmentStatusTest {

    @Test
    void happyPathIsAllowed() {
        assertTrue(CREATED.canTransitionTo(PICKED_UP));
        assertTrue(PICKED_UP.canTransitionTo(IN_WAREHOUSE));
        assertTrue(IN_WAREHOUSE.canTransitionTo(OUT_FOR_DELIVERY));
        assertTrue(OUT_FOR_DELIVERY.canTransitionTo(DELIVERED));
    }

    @Test
    void failedDeliveryCanBeRetried() {
        assertTrue(OUT_FOR_DELIVERY.canTransitionTo(FAILED_DELIVERY));
        assertTrue(FAILED_DELIVERY.canTransitionTo(OUT_FOR_DELIVERY));
    }

    @Test
    void skippingStepsIsRejected() {
        assertFalse(CREATED.canTransitionTo(DELIVERED));
        assertFalse(CREATED.canTransitionTo(OUT_FOR_DELIVERY));
        assertFalse(IN_WAREHOUSE.canTransitionTo(DELIVERED));
    }

    @Test
    void finalStatusesHaveNoNext() {
        assertTrue(DELIVERED.allowedNext().isEmpty());
        assertTrue(CANCELLED.allowedNext().isEmpty());
    }
}
