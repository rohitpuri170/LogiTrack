package com.example.demo.api;

import com.example.demo.entity.Customer;
import com.example.demo.entity.DeliveryAgent;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import com.example.demo.entity.DeliveryAgent;
/** End-to-end API tests against an in-memory H2 database (profile "test"). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegrationTest {

    private static final String PASSWORD = "Passw0rd!123";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired PasswordEncoder encoder;
    @Autowired UserRepository users;
    @Autowired CustomerRepository customers;
    @Autowired DeliveryAgentRepository agents;
    @Autowired WarehouseRepository warehouses;
    @Autowired ShipmentRepository shipments;
    @Autowired ShipmentHistoryRepository history;
    @Autowired DeliveryRepository deliveries;
    @Autowired NotificationRepository notifications;

    private String adminToken;

    @BeforeEach
    void setUp() throws Exception {
        notifications.deleteAll();
        deliveries.deleteAll();
        history.deleteAll();
        shipments.deleteAll();
        customers.deleteAll();
        agents.deleteAll();
        warehouses.deleteAll();
        users.deleteAll();
        users.save(User.builder().fullName("Admin").email("admin@test.com")
                .password(encoder.encode(PASSWORD)).role(Role.ROLE_ADMIN).enabled(true).build());
        adminToken = login("admin@test.com");
    }

    // ------------------------------------------------------------------ helpers

    private String login(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(java.util.Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private ResultActions register(String email) throws Exception {
        return mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("fullName", "Test User", "email", email, "password", PASSWORD))));
    }

    private JsonNode postJson(String path, String token, Object body) throws Exception {
        String res = mvc.perform(post(path)
                        .header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString();
        return json.readTree(res);
    }

    private JsonNode createShipment(String token, Long customerId) throws Exception {
        java.util.Map<String, Object> body = new java.util.HashMap<>();
        body.put("senderName", "Sender");
        body.put("receiverName", "Receiver");
        body.put("origin", "Karachi");
        body.put("destination", "Lahore");
        if (customerId != null) body.put("customerId", customerId);
        return postJson("/api/shipments", token, body);
    }

    private void setStatus(String token, long id, String status, int expected) throws Exception {
        mvc.perform(put("/api/shipments/" + id + "/status").param("status", status)
                .header("Authorization", "Bearer " + token)).andExpect(status().is(expected));
    }

    // ------------------------------------------------------------------ authentication

    @Test
    void protectedEndpointWithoutTokenReturns401Json() throws Exception {
        mvc.perform(get("/api/shipments")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void invalidTokenReturns401() throws Exception {
        mvc.perform(get("/api/shipments").header("Authorization", "Bearer not.a.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid or expired token"));
    }

    @Test
    void wrongPasswordReturns401() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@test.com\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registerThenLoginReturnsCustomerRole() throws Exception {
        register("new@test.com").andExpect(status().isCreated());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(java.util.Map.of("email", "new@test.com", "password", PASSWORD))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ROLE_CUSTOMER"))
                .andExpect(jsonPath("$.token", not(emptyString())));
    }

    @Test
    void duplicateRegistrationReturns409AndWeakPasswordReturns400() throws Exception {
        register("dup@test.com").andExpect(status().isCreated());
        register("dup@test.com").andExpect(status().isConflict());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"A\",\"email\":\"a@test.com\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    // ------------------------------------------------------------------ shipments

    @Test
    void adminCreatesShipmentWithGeneratedTrackingNumberAndHistory() throws Exception {
        JsonNode created = createShipment(adminToken, null);
        org.junit.jupiter.api.Assertions.assertTrue(created.get("trackingNumber").asText().startsWith("LT-"));
        mvc.perform(get("/api/shipments/" + created.get("id").asLong() + "/history")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].status").value("CREATED"));
    }

    @Test
    void duplicateTrackingNumberReturns409() throws Exception {
        String body = "{\"trackingNumber\":\"TRK500\",\"senderName\":\"A\",\"receiverName\":\"B\",\"origin\":\"X\",\"destination\":\"Y\"}";
        mvc.perform(post("/api/shipments").header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isCreated());
        mvc.perform(post("/api/shipments").header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isConflict());
    }

    @Test
    void statusTransitionsAreValidatedAndRecorded() throws Exception {
        long id = createShipment(adminToken, null).get("id").asLong();
        setStatus(adminToken, id, "DELIVERED", 400);
        setStatus(adminToken, id, "PICKED_UP", 200);
        mvc.perform(get("/api/shipments/" + id + "/history").header("Authorization", "Bearer " + adminToken))
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void invalidSortFieldReturns400() throws Exception {
        mvc.perform(get("/api/shipments").param("sortBy", "password").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void filtersByStatusAndSearch() throws Exception {
        long id = createShipment(adminToken, null).get("id").asLong();
        createShipment(adminToken, null);
        setStatus(adminToken, id, "PICKED_UP", 200);
        mvc.perform(get("/api/shipments").param("status", "PICKED_UP").header("Authorization", "Bearer " + adminToken))
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/shipments").param("q", "karachi").header("Authorization", "Bearer " + adminToken))
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    // ------------------------------------------------------------------ authorization

    @Test
    void customerCannotCreateShipments() throws Exception {
        register("cust@test.com").andExpect(status().isCreated());
        String token = login("cust@test.com");
        mvc.perform(post("/api/shipments").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senderName\":\"A\",\"receiverName\":\"B\",\"origin\":\"X\",\"destination\":\"Y\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/users").header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
    }

    @Test
    void customerOnlySeesOwnShipments() throws Exception {
        register("owner@test.com").andExpect(status().isCreated());
        String token = login("owner@test.com");
        Customer owner = customers.findByEmailIgnoreCase("owner@test.com").orElseThrow();
        long mine = createShipment(adminToken, owner.getId()).get("id").asLong();
        long other = createShipment(adminToken, null).get("id").asLong();

        mvc.perform(get("/api/shipments").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(mine));
        mvc.perform(get("/api/shipments/" + other).header("Authorization", "Bearer " + token)).andExpect(status().isNotFound());
        mvc.perform(get("/api/shipments/" + mine + "/history").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].updatedBy").doesNotExist());
    }


@Test
void updatingCustomerUserAlsoUpdatesCustomerProfile() throws Exception {
    // Create a customer account through registration
    register("customer.sync@test.com").andExpect(status().isCreated());

    User user = users.findByEmailIgnoreCase("customer.sync@test.com")
            .orElseThrow();

    Customer customer = customers.findByUser(user).orElseThrow();

    // Add business details that should remain unchanged
    customer.setPhone("03001234567");
    customer.setCompany("Test Logistics");
    customer.setAddress("Karachi");
    customers.save(customer);

    // Update the user through the API
    mvc.perform(put("/api/users/" + user.getId())
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                                "fullName": "Updated Customer",
                                "email": "customer.updated@test.com",
                                "role": "ROLE_CUSTOMER",
                                "enabled": true
                            }
                            """))
            .andExpect(status().isOk());

    // Verify the User record
    User updatedUser = users.findById(user.getId()).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "Updated Customer", updatedUser.getFullName());
    org.junit.jupiter.api.Assertions.assertEquals(
            "customer.updated@test.com", updatedUser.getEmail());

    // Verify the linked Customer profile
    Customer updatedCustomer = customers.findByUser(updatedUser).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "Updated Customer", updatedCustomer.getName());
    org.junit.jupiter.api.Assertions.assertEquals(
            "customer.updated@test.com", updatedCustomer.getEmail());

    // Verify existing business details are preserved
    org.junit.jupiter.api.Assertions.assertEquals("03001234567", updatedCustomer.getPhone());
    org.junit.jupiter.api.Assertions.assertEquals("Test Logistics", updatedCustomer.getCompany());
    org.junit.jupiter.api.Assertions.assertEquals("Karachi", updatedCustomer.getAddress());
}


@Test
void updatingDeliveryAgentUserAlsoUpdatesDeliveryAgentProfile() throws Exception {
    // Create a delivery agent account
    postJson("/api/users", adminToken, java.util.Map.of(
            "fullName", "Test Driver",
            "email", "driver.sync@test.com",
            "password", PASSWORD,
            "role", "ROLE_DELIVERY_AGENT"
    ));

    User user = users.findByEmailIgnoreCase("driver.sync@test.com")
            .orElseThrow();

    var agent = agents.findByUser(user).orElseThrow();

    // Add business details that should remain unchanged
    agent.setPhone("03001234567");
    agent.setVehicle("Honda Bike");
    agent.setActive(true);
    agents.save(agent);

    // Update the user through the API
    mvc.perform(put("/api/users/" + user.getId())
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                                "fullName": "Updated Driver",
                                "email": "driver.updated@test.com",
                                "role": "ROLE_DELIVERY_AGENT",
                                "enabled": true
                            }
                            """))
            .andExpect(status().isOk());

    // Verify User record
    User updatedUser = users.findById(user.getId()).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "Updated Driver", updatedUser.getFullName());
    org.junit.jupiter.api.Assertions.assertEquals(
            "driver.updated@test.com", updatedUser.getEmail());

    // Verify DeliveryAgent profile
    var updatedAgent = agents.findByUser(updatedUser).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "Updated Driver", updatedAgent.getName());
    org.junit.jupiter.api.Assertions.assertEquals(
            "driver.updated@test.com", updatedAgent.getEmail());

    // Verify business details are preserved
    org.junit.jupiter.api.Assertions.assertEquals(
            "03001234567", updatedAgent.getPhone());
    org.junit.jupiter.api.Assertions.assertEquals(
            "Honda Bike", updatedAgent.getVehicle());
    org.junit.jupiter.api.Assertions.assertTrue(updatedAgent.isActive());
}

@Test
void changingCustomerToDeliveryAgentUnlinksOldProfileAndCreatesNewProfile() throws Exception {
    // Create a Customer account
    register("role.change@test.com").andExpect(status().isCreated());

    User user = users.findByEmailIgnoreCase("role.change@test.com")
            .orElseThrow();

    Customer customer = customers.findByUser(user).orElseThrow();

    // Add details to the existing Customer profile
    customer.setPhone("03001112222");
    customer.setCompany("Original Company");
    customer.setAddress("Karachi");
    customers.save(customer);

    Long customerId = customer.getId();

    // Change the user's role to Delivery Agent
    mvc.perform(put("/api/users/" + user.getId())
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                                "fullName": "Role Changed User",
                                "email": "role.change@test.com",
                                "role": "ROLE_DELIVERY_AGENT",
                                "enabled": true
                            }
                            """))
            .andExpect(status().isOk());

    // Verify updated User role
    User updatedUser = users.findById(user.getId()).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            Role.ROLE_DELIVERY_AGENT, updatedUser.getRole());

    // Verify old Customer profile still exists but is unlinked
    Customer oldCustomer = customers.findById(customerId).orElseThrow();

    org.junit.jupiter.api.Assertions.assertNull(oldCustomer.getUser());
    org.junit.jupiter.api.Assertions.assertEquals(
            "03001112222", oldCustomer.getPhone());
    org.junit.jupiter.api.Assertions.assertEquals(
            "Original Company", oldCustomer.getCompany());
    org.junit.jupiter.api.Assertions.assertEquals(
            "Karachi", oldCustomer.getAddress());

    // Verify new Delivery Agent profile is linked
    var agent = agents.findByUser(updatedUser).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "Role Changed User", agent.getName());
    org.junit.jupiter.api.Assertions.assertEquals(
            "role.change@test.com", agent.getEmail());
}

@Test
void changingDeliveryAgentToCustomerUnlinksOldProfileAndCreatesNewProfile() throws Exception {
    // Create a Delivery Agent account
    postJson("/api/users", adminToken, java.util.Map.of(
            "fullName", "Reverse Test Driver",
            "email", "reverse.role@test.com",
            "password", PASSWORD,
            "role", "ROLE_DELIVERY_AGENT"
    ));

    User user = users.findByEmailIgnoreCase("reverse.role@test.com")
            .orElseThrow();

    var agent = agents.findByUser(user).orElseThrow();

    // Add details to the existing Delivery Agent profile
    agent.setPhone("03002223333");
    agent.setVehicle("Suzuki Bike");
    agent.setActive(true);
    agents.save(agent);

    Long agentId = agent.getId();

    // Change the user's role to Customer
    mvc.perform(put("/api/users/" + user.getId())
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                                "fullName": "Reverse Test Customer",
                                "email": "reverse.role@test.com",
                                "role": "ROLE_CUSTOMER",
                                "enabled": true
                            }
                            """))
            .andExpect(status().isOk());

    // Verify updated User role
    User updatedUser = users.findById(user.getId()).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            Role.ROLE_CUSTOMER, updatedUser.getRole());

    // Verify old Delivery Agent profile still exists but is unlinked
    var oldAgent = agents.findById(agentId).orElseThrow();

    org.junit.jupiter.api.Assertions.assertNull(oldAgent.getUser());
    org.junit.jupiter.api.Assertions.assertEquals(
            "03002223333", oldAgent.getPhone());
    org.junit.jupiter.api.Assertions.assertEquals(
            "Suzuki Bike", oldAgent.getVehicle());
    org.junit.jupiter.api.Assertions.assertTrue(oldAgent.isActive());

    // Verify new Customer profile is linked
    Customer customer = customers.findByUser(updatedUser).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "Reverse Test Customer", customer.getName());
    org.junit.jupiter.api.Assertions.assertEquals(
            "reverse.role@test.com", customer.getEmail());
}

@Test
void duplicateCustomerProfileEmailReturns409AndRollsBackUserUpdate() throws Exception {
    // Create two separate Customer accounts
    register("first.customer@test.com").andExpect(status().isCreated());
    register("second.customer@test.com").andExpect(status().isCreated());

    User firstUser = users.findByEmailIgnoreCase("first.customer@test.com")
            .orElseThrow();

    User secondUser = users.findByEmailIgnoreCase("second.customer@test.com")
            .orElseThrow();

    // Give the second Customer profile an email that is not owned
    // by any User account
    Customer secondCustomer = customers.findByUser(secondUser).orElseThrow();
    secondCustomer.setEmail("reserved.profile@test.com");
    customers.saveAndFlush(secondCustomer);

    // Attempt to update the first User to the reserved profile email
    mvc.perform(put("/api/users/" + firstUser.getId())
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                                "fullName": "First Customer Updated",
                                "email": "reserved.profile@test.com",
                                "role": "ROLE_CUSTOMER",
                                "enabled": true
                            }
                            """))
            .andExpect(status().isConflict());

    // Verify transaction rollback: original User email must remain
    User unchangedUser = users.findById(firstUser.getId()).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "first.customer@test.com", unchangedUser.getEmail());

    // Verify original Customer profile remains linked and unchanged
    Customer unchangedCustomer = customers.findByUser(unchangedUser).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "first.customer@test.com", unchangedCustomer.getEmail());
}

@Test
void duplicateDeliveryAgentProfileEmailReturns409AndRollsBackUserUpdate() throws Exception {
    // Create two separate Delivery Agent accounts
    postJson("/api/users", adminToken, java.util.Map.of(
            "fullName", "First Driver",
            "email", "first.driver@test.com",
            "password", PASSWORD,
            "role", "ROLE_DELIVERY_AGENT"
    ));

    postJson("/api/users", adminToken, java.util.Map.of(
            "fullName", "Second Driver",
            "email", "second.driver@test.com",
            "password", PASSWORD,
            "role", "ROLE_DELIVERY_AGENT"
    ));

    User firstUser = users.findByEmailIgnoreCase("first.driver@test.com")
            .orElseThrow();

    User secondUser = users.findByEmailIgnoreCase("second.driver@test.com")
            .orElseThrow();

    // Reserve an email on the second agent profile
    DeliveryAgent secondAgent = agents.findByUser(secondUser).orElseThrow();
    secondAgent.setEmail("reserved.agent@test.com");
    agents.saveAndFlush(secondAgent);

    // Attempt to update first User to the reserved profile email
    mvc.perform(put("/api/users/" + firstUser.getId())
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                                "fullName": "First Driver Updated",
                                "email": "reserved.agent@test.com",
                                "role": "ROLE_DELIVERY_AGENT",
                                "enabled": true
                            }
                            """))
            .andExpect(status().isConflict());

    // Verify transaction rollback
    User unchangedUser = users.findById(firstUser.getId()).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "first.driver@test.com", unchangedUser.getEmail());

    // Verify original Agent profile remains unchanged
    DeliveryAgent unchangedAgent = agents.findByUser(unchangedUser).orElseThrow();

    org.junit.jupiter.api.Assertions.assertEquals(
            "first.driver@test.com", unchangedAgent.getEmail());
}








@Test
void adminCannotDeactivateOwnAccount() throws Exception {
    long adminId = users.findByEmailIgnoreCase("admin@test.com").orElseThrow().getId();

    mvc.perform(put("/api/users/" + adminId)
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {
                                "fullName": "Admin",
                                "email": "admin@test.com",
                                "role": "ROLE_ADMIN",
                                "enabled": false
                            }
                            """))
            .andExpect(status().isBadRequest());
}


    // ------------------------------------------------------------------ public tracking

    @Test
    void publicTrackingNeedsNoTokenAndHidesPersonalData() throws Exception {
        String tn = createShipment(adminToken, null).get("trackingNumber").asText();
        mvc.perform(get("/api/track/" + tn))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trackingNumber").value(tn))
                .andExpect(jsonPath("$.events", hasSize(1)))
                .andExpect(jsonPath("$.senderName").doesNotExist())
                .andExpect(jsonPath("$.receiverName").doesNotExist());
        mvc.perform(get("/api/track/DOES-NOT-EXIST")).andExpect(status().isNotFound());
    }

    // ------------------------------------------------------------------ delivery workflow

    @Test
    void deliveryWorkflowDrivesShipmentStatus() throws Exception {
        postJson("/api/users", adminToken, java.util.Map.of("fullName", "Driver", "email", "driver@test.com",
                "password", PASSWORD, "role", "ROLE_DELIVERY_AGENT"));
        String agentToken = login("driver@test.com");
        long agentId = agents.findByEmailIgnoreCase("driver@test.com").orElseThrow().getId();
        long shipmentId = createShipment(adminToken, null).get("id").asLong();
        setStatus(adminToken, shipmentId, "PICKED_UP", 200);

        long deliveryId = postJson("/api/deliveries", adminToken, java.util.Map.of("shipmentId", shipmentId, "agentId", agentId))
                .get("id").asLong();

        mvc.perform(get("/api/deliveries").header("Authorization", "Bearer " + agentToken))
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/shipments").header("Authorization", "Bearer " + agentToken)).andExpect(status().isForbidden());

        mvc.perform(put("/api/deliveries/" + deliveryId + "/status").header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/deliveries/" + deliveryId + "/status").header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk());
        mvc.perform(put("/api/deliveries/" + deliveryId + "/status").header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"COMPLETED\",\"notes\":\"Signed by receiver\"}"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/shipments/" + shipmentId).header("Authorization", "Bearer " + adminToken))
                .andExpect(jsonPath("$.status").value("DELIVERED"));
    }

    // ------------------------------------------------------------------ dashboard & reports

    @Test
    void dashboardAndReportsReturnRealCounts() throws Exception {
        createShipment(adminToken, null);
        mvc.perform(get("/api/dashboard/stats").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalShipments").value(1))
                .andExpect(jsonPath("$.byStatus.CREATED").value(1))
                .andExpect(jsonPath("$.monthlyActivity", hasSize(6)));
        mvc.perform(get("/api/reports/summary").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalShipments").value(1));
        mvc.perform(get("/api/reports/shipments.csv").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk()).andExpect(content().contentTypeCompatibleWith("text/csv"));
    }

    @Test
    void corsPreflightAllowsConfiguredOrigin() throws Exception {
        mvc.perform(options("/api/shipments").header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
