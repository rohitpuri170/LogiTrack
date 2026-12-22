package com.example.demo.entity;

import java.util.EnumSet;
import java.util.Set;

public enum ShipmentStatus {
    CREATED, PICKED_UP, IN_WAREHOUSE, OUT_FOR_DELIVERY, DELIVERED, FAILED_DELIVERY, CANCELLED;

    /** Allowed next statuses. DELIVERED and CANCELLED are terminal. */
    public Set<ShipmentStatus> allowedNext() {
        return switch (this) {
            case CREATED -> EnumSet.of(PICKED_UP, CANCELLED);
            case PICKED_UP -> EnumSet.of(IN_WAREHOUSE, OUT_FOR_DELIVERY, CANCELLED);
            case IN_WAREHOUSE -> EnumSet.of(OUT_FOR_DELIVERY, CANCELLED);
            case OUT_FOR_DELIVERY -> EnumSet.of(DELIVERED, FAILED_DELIVERY);
            case FAILED_DELIVERY -> EnumSet.of(OUT_FOR_DELIVERY, IN_WAREHOUSE, CANCELLED);
            case DELIVERED, CANCELLED -> EnumSet.noneOf(ShipmentStatus.class);
        };
    }

    public boolean canTransitionTo(ShipmentStatus next) {
        return allowedNext().contains(next);
    }
}
