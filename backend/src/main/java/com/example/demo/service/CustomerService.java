package com.example.demo.service;

import com.example.demo.dto.CustomerDTO;
import com.example.demo.dto.CustomerRequest;
import com.example.demo.entity.Customer;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.CustomerRepository;
import com.example.demo.repository.ShipmentRepository;
import com.example.demo.util.Specs;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerService {

    private final CustomerRepository customers;
    private final ShipmentRepository shipments;

    public CustomerService(CustomerRepository customers, ShipmentRepository shipments) {
        this.customers = customers;
        this.shipments = shipments;
    }

    @Transactional(readOnly = true)
    public Page<CustomerDTO> list(String q, Pageable pageable) {
        return customers.findAll(Specs.<Customer>search(q, "name", "email", "company", "phone"), pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public CustomerDTO get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public CustomerDTO create(CustomerRequest r) {
        String email = cleanEmail(r.email());
        if (email != null && customers.findByEmailIgnoreCase(email).isPresent()) {
            throw new DuplicateResourceException("A customer with this email already exists");
        }
        Customer c = Customer.builder().name(r.name().trim()).email(email).phone(r.phone())
                .company(r.company()).address(r.address()).build();
        return toDto(customers.save(c));
    }

    @Transactional
    public CustomerDTO update(Long id, CustomerRequest r) {
        Customer c = find(id);
        String email = cleanEmail(r.email());
        if (email != null && customers.findByEmailIgnoreCase(email).filter(x -> !x.getId().equals(id)).isPresent()) {
            throw new DuplicateResourceException("A customer with this email already exists");
        }
        c.setName(r.name().trim());
        c.setEmail(email);
        c.setPhone(r.phone());
        c.setCompany(r.company());
        c.setAddress(r.address());
        return toDto(customers.save(c));
    }

    @Transactional
    public void delete(Long id) {
        Customer c = find(id);
        if (c.getUser() != null) {
            throw new BadRequestException("This customer has a login account. Deactivate the user instead of deleting the customer");
        }
        if (shipments.countByCustomerId(id) > 0) {
            throw new BadRequestException("Customer has shipments and cannot be deleted");
        }
        customers.delete(c);
    }

    private Customer find(Long id) {
        return customers.findById(id).orElseThrow(() -> new ResourceNotFoundException("Customer not found with id " + id));
    }

    private CustomerDTO toDto(Customer c) {
        return CustomerDTO.from(c, shipments.countByCustomerId(c.getId()));
    }

    private static String cleanEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase();
    }
}
