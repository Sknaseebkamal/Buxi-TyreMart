package com.tyremart.tyremart.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.tyremart.tyremart.dto.LoginRequest;
import com.tyremart.tyremart.dto.LoginResponse;
import com.tyremart.tyremart.dto.RegisterRequest;
import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.UserRepository;
import com.tyremart.tyremart.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // =========================
    // LOGIN
    // =========================

    public LoginResponse login(LoginRequest loginRequest) {

        User user = userRepository
                .findByEmail(loginRequest.getEmail())
                .orElse(null);

        // User not found
        if (user == null) {
            return new LoginResponse(
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    "Invalid email or password"
            );
        }

        // Prevent deleted accounts from logging in
        if ("DELETED".equalsIgnoreCase(user.getRole())) {
            return new LoginResponse(
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    "This account has been deleted."
            );
        }

        // Verify password
        boolean passwordMatches = passwordEncoder.matches(
                loginRequest.getPassword(),
                user.getPassword()
        );

        if (!passwordMatches) {
            return new LoginResponse(
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    "Invalid email or password"
            );
        }

        // Allow only the supported account roles
        if (!"ADMIN".equalsIgnoreCase(user.getRole())
                && !"CUSTOMER".equalsIgnoreCase(user.getRole())) {

            return new LoginResponse(
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    "This account cannot log in."
            );
        }

        // Generate JWT
        String token = jwtService.generateToken(
                user.getEmail(),
                user.getRole()
        );

        // Successful login
        return new LoginResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                token,
                "Login successful"
        );
    }

    // =========================
    // REGISTER
    // =========================

    public LoginResponse register(RegisterRequest request) {

        // Check whether email already exists
        if (userRepository
                .findByEmail(request.getEmail())
                .isPresent()) {

            return new LoginResponse(
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    "Email already registered"
            );
        }

        User user = new User();

        user.setName(request.getName());
        user.setEmail(request.getEmail());

        // Encrypt password
        user.setPassword(
                passwordEncoder.encode(request.getPassword())
        );

        user.setPhone(request.getPhone());

        // Public registration always creates a customer
        user.setRole("CUSTOMER");

        User savedUser = userRepository.save(user);

        return new LoginResponse(
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail(),
                savedUser.getPhone(),
                savedUser.getRole(),
                null,
                "Registration successful"
        );
    }
}