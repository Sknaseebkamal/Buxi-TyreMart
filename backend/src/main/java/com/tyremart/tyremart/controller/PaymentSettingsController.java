package com.tyremart.tyremart.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.tyremart.tyremart.entity.PaymentSettings;
import com.tyremart.tyremart.service.PaymentSettingsService;

@RestController
@RequestMapping("/api/admin/payment-settings")
public class PaymentSettingsController {

    private final PaymentSettingsService paymentSettingsService;

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    public PaymentSettingsController(
            PaymentSettingsService paymentSettingsService) {

        this.paymentSettingsService = paymentSettingsService;
    }

    // 1. GET PAYMENT SETTINGS
    @GetMapping
    public ResponseEntity<?> getPaymentSettings() {

        PaymentSettings settings = paymentSettingsService.getSettings();

        if (settings == null) {
            return ResponseEntity.ok(
                    Map.of("message", "Payment settings not configured")
            );
        }

        return ResponseEntity.ok(settings);
    }

    // 2. SAVE OR UPDATE PAYMENT SETTINGS
    @PutMapping
    public ResponseEntity<?> updatePaymentSettings(
            @RequestBody PaymentSettings settings) {

        if (settings.getUpiId() == null
                || settings.getUpiId().isBlank()) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "UPI ID is required")
            );
        }

        PaymentSettings saved =
                paymentSettingsService.saveSettings(settings);

        return ResponseEntity.ok(saved);
    }

    // 3. UPLOAD OR CHANGE BANK QR IMAGE
    @PostMapping(
            value = "/qr",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> uploadQrImage(
            @RequestParam("image") MultipartFile image) {

        if (image == null || image.isEmpty()) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Please select a QR image")
            );
        }

        if (image.getSize() > MAX_FILE_SIZE) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "QR image must be 5 MB or smaller")
            );
        }

        String contentType = image.getContentType();

        if (contentType == null
                || !ALLOWED_TYPES.contains(
                        contentType.toLowerCase(Locale.ROOT))) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "Only JPG, PNG and WEBP images are allowed")
            );
        }

        String extension = switch (
                contentType.toLowerCase(Locale.ROOT)) {

            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> "";
        };

        String fileName = "bank-qr-" + UUID.randomUUID() + extension;

        try {

            Path uploadDirectory = Paths.get("uploads")
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadDirectory);

            Path destination = uploadDirectory
                    .resolve(fileName)
                    .normalize();

            if (!destination.startsWith(uploadDirectory)) {
                return ResponseEntity.badRequest().body(
                        Map.of("message", "Invalid file path")
                );
            }

            Files.copy(image.getInputStream(), destination);

            String imagePath = "/uploads/" + fileName;

            PaymentSettings saved =
                    paymentSettingsService.updateQrImagePath(imagePath);

            return ResponseEntity.ok(
                    Map.of(
                            "message", "Bank QR uploaded successfully",
                            "qrImagePath", saved.getQrImagePath()
                    )
            );

        } catch (IOException exception) {

            return ResponseEntity.status(
                    HttpStatus.INTERNAL_SERVER_ERROR
            ).body(
                    Map.of("message", "Unable to upload QR image")
            );
        }
    }
}