package com.example.demo.config;

import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.UserProfileService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * On startup: gives users created before customer/agent profiles existed a matching profile,
 * and creates the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD when those are set.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final UserProfileService profiles;
    private final String email;
    private final String password;
    private final String name;

    public DataInitializer(UserRepository users, PasswordEncoder encoder, UserProfileService profiles,
                           @Value("${app.admin.email:}") String email,
                           @Value("${app.admin.password:}") String password,
                           @Value("${app.admin.name:System Admin}") String name) {
        this.users = users;
        this.encoder = encoder;
        this.profiles = profiles;
        this.email = email;
        this.password = password;
        this.name = name;
    }

    @Override
    public void run(String... args) {
        users.findAll().forEach(profiles::ensureProfile);
        if (email.isBlank() || password.isBlank()) {
            log.info("ADMIN_EMAIL / ADMIN_PASSWORD not set: skipping admin bootstrap");
            return;
        }
        if (password.length() < 8) {
            log.warn("ADMIN_PASSWORD is shorter than 8 characters: skipping admin bootstrap");
            return;
        }
        if (users.existsByEmailIgnoreCase(email)) {
            return;
        }
        users.save(User.builder().fullName(name).email(email.trim().toLowerCase())
                .password(encoder.encode(password)).role(Role.ROLE_ADMIN).enabled(true).build());
        log.info("Bootstrap administrator created for {}", email);
    }
}
