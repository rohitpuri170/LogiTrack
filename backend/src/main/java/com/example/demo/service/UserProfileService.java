
package com.example.demo.service;

import com.example.demo.entity.Customer;
import com.example.demo.entity.DeliveryAgent;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.repository.CustomerRepository;
import com.example.demo.repository.DeliveryAgentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserProfileService {

    private final CustomerRepository customers;
    private final DeliveryAgentRepository agents;

    public UserProfileService(
            CustomerRepository customers,
            DeliveryAgentRepository agents) {
        this.customers = customers;
        this.agents = agents;
    }

    @Transactional
    public void ensureProfile(User user) {
        syncProfile(user, null);
    }

    @Transactional
    public void syncProfile(User user, Role oldRole) {

        Role newRole = user.getRole();

        // Unlink old Customer profile when role changes
        if (oldRole == Role.ROLE_CUSTOMER
                && newRole != Role.ROLE_CUSTOMER) {

            customers.findByUser(user).ifPresent(customer -> {
                customer.setUser(null);
                customers.save(customer);
            });
        }

        // Unlink old DeliveryAgent profile when role changes
        if (oldRole == Role.ROLE_DELIVERY_AGENT
                && newRole != Role.ROLE_DELIVERY_AGENT) {

            agents.findByUser(user).ifPresent(agent -> {
                agent.setUser(null);
                agents.save(agent);
            });
        }

        switch (newRole) {

            case ROLE_CUSTOMER -> syncCustomer(user);

            case ROLE_DELIVERY_AGENT -> syncDeliveryAgent(user);

            default -> {
                // ADMIN does not require a profile
            }
        }
    }

    private void syncCustomer(User user) {

        Customer customer = customers.findByUser(user)
                .orElseGet(() -> customers
                        .findByEmailIgnoreCase(user.getEmail())
                        .filter(c -> c.getUser() == null)
                        .orElseGet(() -> {
                            if (customers.findByEmailIgnoreCase(user.getEmail()).isPresent()) {
                                throw new DuplicateResourceException(
                                        "A customer profile with this email already exists");
                            }

                            return Customer.builder()
                                    .name(user.getFullName())
                                    .email(user.getEmail())
                                    .build();
                        }));

        checkCustomerEmail(customer, user.getEmail());

        customer.setName(user.getFullName());
        customer.setEmail(user.getEmail());
        customer.setUser(user);

        customers.save(customer);
    }

    private void syncDeliveryAgent(User user) {

        DeliveryAgent agent = agents.findByUser(user)
                .orElseGet(() -> agents
                        .findByEmailIgnoreCase(user.getEmail())
                        .filter(a -> a.getUser() == null)
                        .orElseGet(() -> {
                            if (agents.findByEmailIgnoreCase(user.getEmail()).isPresent()) {
                                throw new DuplicateResourceException(
                                        "A delivery agent profile with this email already exists");
                            }

                            return DeliveryAgent.builder()
                                    .name(user.getFullName())
                                    .email(user.getEmail())
                                    .active(true)
                                    .build();
                        }));

        checkAgentEmail(agent, user.getEmail());

        agent.setName(user.getFullName());
        agent.setEmail(user.getEmail());
        agent.setUser(user);

        agents.save(agent);
    }

    private void checkCustomerEmail(Customer customer, String email) {

        customers.findByEmailIgnoreCase(email).ifPresent(existing -> {
            if (!existing.getId().equals(customer.getId())) {
                throw new DuplicateResourceException(
                        "A customer profile with this email already exists");
            }
        });
    }

    private void checkAgentEmail(DeliveryAgent agent, String email) {

        agents.findByEmailIgnoreCase(email).ifPresent(existing -> {
            if (!existing.getId().equals(agent.getId())) {
                throw new DuplicateResourceException(
                        "A delivery agent profile with this email already exists");
            }
        });
    }
}
