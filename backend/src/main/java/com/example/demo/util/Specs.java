package com.example.demo.util;

import com.example.demo.exception.BadRequestException;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.Arrays;
import java.util.Set;

/** Small helpers for null-safe JPA specifications and validated paging. */
public final class Specs {

    private Specs() {
    }

    /** Case-insensitive "contains" match on any of the given string fields; null when q is blank. */
    public static <T> Specification<T> search(String q, String... fields) {
        if (q == null || q.isBlank()) return null;
        String pattern = "%" + q.trim().toLowerCase() + "%";
        return (root, cq, cb) -> cb.or(Arrays.stream(fields)
                .map(f -> cb.like(cb.lower(root.get(f)), pattern))
                .toArray(Predicate[]::new));
    }

    public static <T> Specification<T> eq(String field, Object value) {
        return value == null ? null : (root, cq, cb) -> cb.equal(root.get(field), value);
    }

    /** Builds a Pageable, rejecting unknown sort fields (400) and capping page size at 100. */
    public static Pageable page(int page, int size, String sortBy, String direction, Set<String> allowedSort) {
        if (page < 0) throw new BadRequestException("page must be >= 0");
        if (size < 1) throw new BadRequestException("size must be >= 1");
        if (!allowedSort.contains(sortBy)) {
            throw new BadRequestException("Invalid sortBy. Allowed: " + String.join(", ", allowedSort));
        }
        Sort.Direction dir = "desc".equalsIgnoreCase(direction) ? Sort.Direction.DESC : Sort.Direction.ASC;
        return PageRequest.of(page, Math.min(size, 100), Sort.by(dir, sortBy));
    }
}
