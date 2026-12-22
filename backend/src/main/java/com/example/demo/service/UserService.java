package com.example.demo.service;

import com.example.demo.dto.PasswordRequest;
import com.example.demo.dto.UserCreateRequest;
import com.example.demo.dto.UserDTO;
import com.example.demo.dto.UserUpdateRequest;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.DuplicateResourceException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.UserRepository;
import com.example.demo.security.CurrentUser;
import com.example.demo.util.Specs;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final CurrentUser currentUser;
    private final UserProfileService profiles;

    public UserService(UserRepository users, PasswordEncoder encoder, CurrentUser currentUser, UserProfileService profiles) {
        this.users = users;
        this.encoder = encoder;
        this.currentUser = currentUser;
        this.profiles = profiles;
    }

    @Transactional(readOnly = true)
    public Page<UserDTO> list(String q, Role role, Boolean enabled, Pageable pageable) {
        Specification<User> spec = Specification.where(Specs.<User>search(q, "fullName", "email"))
                .and(Specs.eq("role", role)).and(Specs.eq("enabled", enabled));
        return users.findAll(spec, pageable).map(UserDTO::from);
    }

    @Transactional(readOnly = true)
    public UserDTO get(Long id) {
        return UserDTO.from(find(id));
    }

    @Transactional
    public UserDTO create(UserCreateRequest r) {
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }
        User user = users.save(User.builder().fullName(r.fullName().trim()).email(email)
                .password(encoder.encode(r.password())).role(r.role()).enabled(true).build());
         profiles.syncProfile(user, null);
     return UserDTO.from(user);
    }



@Transactional
public UserDTO update(Long id, UserUpdateRequest r) {
    User me = currentUser.require();
    User user = find(id);

    // Save old role before changing it
    Role oldRole = user.getRole();

    // Normalize email
    String email = r.email().trim().toLowerCase();

    // Check whether another user already owns this email
    if (!user.getEmail().equalsIgnoreCase(email)
            && users.existsByEmailIgnoreCase(email)) {
        throw new DuplicateResourceException(
                "An account with this email already exists");
    }

    // Prevent self-demotion or self-deactivation
    boolean selfLosingAccess = user.getId().equals(me.getId())
            && (r.role() != Role.ROLE_ADMIN || !r.enabled());

    if (selfLosingAccess) {
        throw new BadRequestException(
                "You cannot deactivate or demote your own account");
    }

    // Protect the last active administrator
    boolean removingAdmin = user.getRole() == Role.ROLE_ADMIN
            && user.isEnabled()
            && (r.role() != Role.ROLE_ADMIN || !r.enabled());

    if (removingAdmin
            && users.countByRoleAndEnabledTrue(Role.ROLE_ADMIN) <= 1) {
        throw new BadRequestException(
                "At least one active administrator is required");
    }

    user.setFullName(r.fullName().trim());
    user.setEmail(email);
    user.setRole(r.role());
    user.setEnabled(r.enabled());

    User saved = users.save(user);

    // Synchronize profile according to role and user details
    profiles.syncProfile(saved, oldRole);

    return UserDTO.from(saved);
}


    @Transactional
    public void resetPassword(Long id, PasswordRequest r) {
        User user = find(id);
        user.setPassword(encoder.encode(r.newPassword()));
        users.save(user);
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found with id " + id));
    }
}
