package com.tyremart.tyremart.controller;

import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.UserRepository;

@RestController
@RequestMapping("/api/admin/customers")
public class AdminCustomerController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminCustomerController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteCustomer(
            @PathVariable Long id) {

        Optional<User> optionalUser = userRepository.findById(id);

        if (optionalUser.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Customer not found."));
        }

        User customer = optionalUser.get();

        if (!"CUSTOMER".equalsIgnoreCase(customer.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            "Only customer accounts can be deleted."));
        }

        // Remove identifying details while preserving the customer ID.
        customer.setName("Deleted Customer");
        customer.setEmail("deleted_customer_" + customer.getId()
                + "@deleted.invalid");
        customer.setPhone("DELETED");
        customer.setPassword(passwordEncoder.encode(
                java.util.UUID.randomUUID().toString()));

        // Mark the account as deleted so it cannot log in.
        customer.setRole("DELETED");

        userRepository.save(customer);

        return ResponseEntity.ok(Map.of(
                "message",
                "Customer personal details deleted. Order history preserved."));
    }
}