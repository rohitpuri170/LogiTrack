package com.example.demo.service;

import com.example.demo.dto.AgentDTO;
import com.example.demo.dto.AgentRequest;
import com.example.demo.entity.DeliveryAgent;
import com.example.demo.entity.DeliveryStatus;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.DeliveryAgentRepository;
import com.example.demo.repository.DeliveryRepository;
import com.example.demo.util.Specs;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DeliveryAgentService {

    private static final List<DeliveryStatus> OPEN = List.of(DeliveryStatus.ASSIGNED, DeliveryStatus.IN_PROGRESS);

    private final DeliveryAgentRepository agents;
    private final DeliveryRepository deliveries;

    public DeliveryAgentService(DeliveryAgentRepository agents, DeliveryRepository deliveries) {
        this.agents = agents;
        this.deliveries = deliveries;
    }

    @Transactional(readOnly = true)
    public Page<AgentDTO> list(String q, Boolean active, Pageable pageable) {
        Specification<DeliveryAgent> spec = Specification.<DeliveryAgent>where(Specs.<DeliveryAgent>search(q, "name", "email", "phone", "vehicle"))
                .and(Specs.<DeliveryAgent>eq("active", active));
        return agents.findAll(spec, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public AgentDTO get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public AgentDTO create(AgentRequest r) {
        String email = cleanEmail(r.email());
        if (email != null && agents.findByEmailIgnoreCase(email).isPresent()) {
            throw new DuplicateResourceException("An agent with this email already exists");
        }
        DeliveryAgent a = DeliveryAgent.builder().name(r.name().trim()).email(email).phone(r.phone())
                .vehicle(r.vehicle()).active(r.active() == null || r.active()).build();
        return toDto(agents.save(a));
    }

    @Transactional
    public AgentDTO update(Long id, AgentRequest r) {
        DeliveryAgent a = find(id);
        String email = cleanEmail(r.email());
        if (email != null && agents.findByEmailIgnoreCase(email).filter(x -> !x.getId().equals(id)).isPresent()) {
            throw new DuplicateResourceException("An agent with this email already exists");
        }
        boolean active = r.active() == null ? a.isActive() : r.active();
        if (!active && deliveries.countByAgentAndStatusIn(a, OPEN) > 0) {
            throw new BadRequestException("Agent has open deliveries. Reassign them before deactivating");
        }
        a.setName(r.name().trim());
        a.setEmail(email);
        a.setPhone(r.phone());
        a.setVehicle(r.vehicle());
        a.setActive(active);
        return toDto(agents.save(a));
    }

    @Transactional
    public void delete(Long id) {
        DeliveryAgent a = find(id);
        if (a.getUser() != null) {
            throw new BadRequestException("This agent has a login account. Deactivate the user instead of deleting the agent");
        }
        if (deliveries.countByAgent(a) > 0) {
            throw new BadRequestException("Agent has delivery records and cannot be deleted. Deactivate instead");
        }
        agents.delete(a);
    }

    private DeliveryAgent find(Long id) {
        return agents.findById(id).orElseThrow(() -> new ResourceNotFoundException("Agent not found with id " + id));
    }

    private AgentDTO toDto(DeliveryAgent a) {
        return AgentDTO.from(a, deliveries.countByAgentAndStatusIn(a, OPEN));
    }

    private static String cleanEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase();
    }
}
