package com.tyremart.tyremart.controller;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.UserRepository;

@RestController
public class PasswordTestController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public PasswordTestController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/reset-admin-password")
    public String resetAdminPassword() {

        User user = userRepository
                .findByEmail("admin@tyremart.com")
                .orElse(null);

        if (user == null) {
            return "Admin user not found";
        }

        String newPassword = passwordEncoder.encode("Admin123456");

        user.setPassword(newPassword);
        user.setRole("ADMIN");

        userRepository.save(user);

        boolean matches = passwordEncoder.matches(
                "Admin123456",
                user.getPassword()
        );

        return "Admin password reset | Role: "
                + user.getRole()
                + " | Password matches: "
                + matches;
    }
}