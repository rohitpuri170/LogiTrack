package com.example.demo.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.Map;

/** Uniform JSON error body. {@code errors} holds per-field messages for validation failures. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(LocalDateTime timestamp, int status, String error, String message, Map<String, String> errors) {

    public static ApiError of(HttpStatus status, String message) {
        return new ApiError(LocalDateTime.now(), status.value(), status.getReasonPhrase(), message, null);
    }

    public static ApiError of(HttpStatus status, String message, Map<String, String> errors) {
        return new ApiError(LocalDateTime.now(), status.value(), status.getReasonPhrase(), message, errors);
    }
}
