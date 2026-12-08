package com.tyremart.tyremart.service;

import java.util.Optional;

import org.springframework.stereotype.Service;

import com.tyremart.tyremart.entity.PaymentSettings;
import com.tyremart.tyremart.repository.PaymentSettingsRepository;

@Service
public class PaymentSettingsService {

    private final PaymentSettingsRepository paymentSettingsRepository;

    public PaymentSettingsService(
            PaymentSettingsRepository paymentSettingsRepository) {

        this.paymentSettingsRepository = paymentSettingsRepository;
    }

    // 1. Get payment settings
    public PaymentSettings getSettings() {

        return paymentSettingsRepository.findFirstByOrderByIdAsc()
                .orElse(null);
    }

    // 2. Save or update payment settings
    public PaymentSettings saveSettings(PaymentSettings settings) {

        Optional<PaymentSettings> existing =
                paymentSettingsRepository.findFirstByOrderByIdAsc();

        if (existing.isPresent()) {

            PaymentSettings current = existing.get();

            current.setUpiId(settings.getUpiId());
            current.setAccountHolderName(settings.getAccountHolderName());
            current.setBankName(settings.getBankName());
            current.setInstructions(settings.getInstructions());
            current.setEnabled(settings.isEnabled());

            return paymentSettingsRepository.save(current);
        }

        return paymentSettingsRepository.save(settings);
    }

    // 3. Enable UPI payment
    public PaymentSettings enableUPI() {

        PaymentSettings settings = getSettings();

        if (settings == null) {
            throw new RuntimeException("Payment settings not configured");
        }

        settings.setEnabled(true);

        return paymentSettingsRepository.save(settings);
    }

    // 4. Disable UPI payment
    public PaymentSettings disableUPI() {

        PaymentSettings settings = getSettings();

        if (settings == null) {
            throw new RuntimeException("Payment settings not configured");
        }

        settings.setEnabled(false);

        return paymentSettingsRepository.save(settings);
    }

    // 5. Update uploaded QR image path
    public PaymentSettings updateQrImagePath(String imagePath) {

        PaymentSettings settings = getSettings();

        if (settings == null) {
            settings = new PaymentSettings();
        }

        settings.setQrImagePath(imagePath);

        return paymentSettingsRepository.save(settings);
    }
}