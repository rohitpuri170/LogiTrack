package com.example.demo.dto;

import com.example.demo.entity.Customer;

import java.time.LocalDateTime;

public record CustomerDTO(Long id, String name, String email, String phone, String company, String address,
                          boolean hasAccount, long shipmentCount, LocalDateTime createdAt) {

    public static CustomerDTO from(Customer c, long shipmentCount) {
        return new CustomerDTO(c.getId(), c.getName(), c.getEmail(), c.getPhone(), c.getCompany(), c.getAddress(),
                c.getUser() != null, shipmentCount, c.getCreatedAt());
    }
}
