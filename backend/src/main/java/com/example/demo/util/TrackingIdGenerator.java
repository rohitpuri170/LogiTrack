package com.example.demo.util;

import java.security.SecureRandom;

public final class TrackingIdGenerator {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1
    private static final SecureRandom RANDOM = new SecureRandom();

    private TrackingIdGenerator() {
    }

    /** Example: LT-7KQ2M9XB4D */
    public static String generate() {
        StringBuilder sb = new StringBuilder("LT-");
        for (int i = 0; i < 10; i++) {
            sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
