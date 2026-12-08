package com.tyremart.tyremart.service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;

@Service
public class UpiQrCodeService {

    // Generate dynamic UPI QR code
    public String generateUpiQr(
            String upiId,
            String accountHolderName,
            BigDecimal amount,
            String orderReference) throws Exception {

        // Validate UPI ID
        if (upiId == null || !upiId.matches("[^\\s@]+@[^\\s@]+")) {
            throw new IllegalArgumentException("Invalid UPI ID");
        }

        // Validate amount
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Invalid payment amount");
        }

        if (orderReference == null || orderReference.isBlank()) {
            throw new IllegalArgumentException("Order reference is required");
        }

        BigDecimal finalAmount =
                amount.setScale(2, RoundingMode.HALF_UP);

        // Create UPI payment information
        String upiUrl =
                "upi://pay"
                + "?pa=" + encode(upiId)
                + "&pn=" + encode(accountHolderName)
                + "&am=" + finalAmount.toPlainString()
                + "&cu=INR"
                + "&tn=" + encode("TyreMart Order " + orderReference);

        // QR Code settings
        QRCodeWriter qrCodeWriter = new QRCodeWriter();

        Map<EncodeHintType, Object> hints = new HashMap<>();

        hints.put(EncodeHintType.MARGIN, 2);

        BitMatrix bitMatrix = qrCodeWriter.encode(
                upiUrl,
                BarcodeFormat.QR_CODE,
                350,
                350,
                hints
        );

        // Convert QR into PNG image
        ByteArrayOutputStream outputStream =
                new ByteArrayOutputStream();

        MatrixToImageWriter.writeToStream(
                bitMatrix,
                "PNG",
                outputStream
        );

        // Convert image into Base64
        String base64Image = Base64.getEncoder()
                .encodeToString(outputStream.toByteArray());

        return "data:image/png;base64," + base64Image;
    }

    // Encode UPI information
    private String encode(String value) {

        return URLEncoder.encode(
                value == null ? "" : value,
                StandardCharsets.UTF_8
        );
    }
}