
package com.tyremart.tyremart.service;
import java.nio.file.Paths;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.tyremart.tyremart.dto.CheckoutRequest;
import com.tyremart.tyremart.dto.CheckoutResponse;
import com.tyremart.tyremart.entity.Order;
import com.tyremart.tyremart.entity.OrderItem;
import com.tyremart.tyremart.entity.PaymentSettings;
import com.tyremart.tyremart.entity.Product;
import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.OrderItemRepository;
import com.tyremart.tyremart.repository.OrderRepository;
import com.tyremart.tyremart.repository.ProductRepository;
import com.tyremart.tyremart.repository.UserRepository;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final PaymentSettingsService paymentSettingsService;
    private final UpiQrCodeService upiQrCodeService;

    @Value("${tyremart.payment-proof-dir:uploads/payment-proofs}")
    private String paymentProofDirectory;

    public OrderService(
            OrderRepository orderRepository,
            UserRepository userRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository,
            PaymentSettingsService paymentSettingsService,
            UpiQrCodeService upiQrCodeService) {

        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.paymentSettingsService = paymentSettingsService;
        this.upiQrCodeService = upiQrCodeService;
    }

    // ADMIN: GET ALL ORDERS
    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    // CUSTOMER: GET OWN ORDERS
    public List<Order> getMyOrders(String email) {

        User user = userRepository.findByEmail(email).orElse(null);

        if (user == null) {
            return List.of();
        }

        return orderRepository.findByUserId(user.getId());
    }

    // GET ORDER BY ID
    public Order getOrderById(Long id) {
        return orderRepository.findById(id).orElse(null);
    }

    // SECURE CHECKOUT
    @Transactional
    public CheckoutResponse checkout(
            CheckoutRequest request,
            String email) throws Exception {

        if (request == null
                || request.getItems() == null
                || request.getItems().isEmpty()) {

            throw new IllegalArgumentException("Your cart is empty.");
        }

        String customerName = request.getCustomerName();
        String mobile = request.getMobile();
        String address = request.getAddress();
        String city = request.getCity();
        String pincode = request.getPincode();

        if (customerName == null || customerName.isBlank()) {
            throw new IllegalArgumentException("Customer name is required.");
        }

        mobile = mobile == null ? "" : mobile.trim();

        if (!mobile.matches("[6-9][0-9]{9}")) {
            throw new IllegalArgumentException(
                    "Enter a valid 10-digit Indian mobile number.");
        }

        if (address == null || address.isBlank()) {
            throw new IllegalArgumentException("Delivery address is required.");
        }

        if (city == null || city.isBlank()) {
            throw new IllegalArgumentException("City is required.");
        }

        if (pincode == null || !pincode.trim().matches("[0-9]{6}")) {
            throw new IllegalArgumentException(
                    "Enter a valid 6-digit PIN code.");
        }

        String paymentMethod = request.getPaymentMethod();

        if (paymentMethod == null) {
            throw new IllegalArgumentException(
                    "Please select a payment method.");
        }

        paymentMethod = paymentMethod.trim().toUpperCase();

        if (!paymentMethod.equals("UPI")
                && !paymentMethod.equals("COD")) {
            throw new IllegalArgumentException(
                    "Invalid payment method. Select UPI or COD.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found."));

        Map<Long, Integer> requestedItems = new HashMap<>();

        for (CheckoutRequest.CheckoutItem item : request.getItems()) {

            if (item == null
                    || item.getProductId() == null
                    || item.getQuantity() <= 0) {

                throw new IllegalArgumentException(
                        "Invalid product or quantity.");
            }

            requestedItems.merge(
                    item.getProductId(),
                    item.getQuantity(),
                    Math::addExact);
        }

        BigDecimal total = BigDecimal.ZERO;
        Map<Long, Product> lockedProducts = new HashMap<>();

        for (Map.Entry<Long, Integer> entry : requestedItems.entrySet()) {

            Product product = productRepository
                    .findByIdForUpdate(entry.getKey())
                    .orElseThrow(() -> new RuntimeException(
                            "Product not found: " + entry.getKey()));

            int requestedQuantity = entry.getValue();

            if (product.getStock() < requestedQuantity) {
                throw new IllegalArgumentException(
                        "Insufficient stock for " + product.getName()
                                + ". Available stock: " + product.getStock());
            }

            if (product.getPrice() <= 0) {
                throw new IllegalArgumentException(
                        "Invalid price for " + product.getName());
            }

            BigDecimal itemTotal = BigDecimal
                    .valueOf(product.getPrice())
                    .multiply(BigDecimal.valueOf(requestedQuantity));

            total = total.add(itemTotal);
            lockedProducts.put(product.getId(), product);
        }

        total = total.setScale(2, RoundingMode.HALF_UP);

        Order order = new Order();

        order.setUserId(user.getId());
        order.setCustomerName(customerName.trim());
        order.setMobile("+91 " + mobile);
        order.setEmail(email);
        order.setAddress(address.trim());
        order.setCity(city.trim());
        order.setPincode(pincode.trim());

        order.setTotalAmount(total.doubleValue());
        order.setOrderDate(LocalDateTime.now());

        order.setStatus("PLACED");
        order.setPaymentStatus("PENDING");
        order.setPaymentMethod(paymentMethod);

        if ("UPI".equals(paymentMethod)) {
            order.setPaymentProofStatus("NOT_SUBMITTED");
        } else {
            order.setPaymentProofStatus("NOT_REQUIRED");
        }

        Order savedOrder = orderRepository.save(order);

     // Generate customer-friendly order reference
     int orderYear = savedOrder.getOrderDate().getYear();

     String orderReference = String.format(
             java.util.Locale.ROOT,
             "BTM-%d-%06d",
             orderYear,
             savedOrder.getId()
     );

     savedOrder.setOrderReference(orderReference);

     savedOrder = orderRepository.save(savedOrder);
        for (Map.Entry<Long, Integer> entry : requestedItems.entrySet()) {

            Product product = lockedProducts.get(entry.getKey());
            int quantity = entry.getValue();

            OrderItem orderItem = new OrderItem();

            orderItem.setOrderId(savedOrder.getId());
            orderItem.setProductId(product.getId());
            orderItem.setQuantity(quantity);
            orderItem.setPrice(product.getPrice());

            orderItemRepository.save(orderItem);

            product.setStock(product.getStock() - quantity);
        }

        CheckoutResponse response = new CheckoutResponse();
        response.setOrder(savedOrder);

        if ("UPI".equals(paymentMethod)) {

            PaymentSettings settings =
                    paymentSettingsService.getSettings();

            if (settings == null
                    || !settings.isEnabled()
                    || settings.getUpiId() == null
                    || settings.getUpiId().isBlank()) {

                throw new IllegalStateException(
                        "UPI payment is currently unavailable.");
            }

            String qrCode = upiQrCodeService.generateUpiQr(
                    settings.getUpiId(),
                    settings.getAccountHolderName(),
                    total,
                    String.valueOf(savedOrder.getId()));

            response.setQrCode(qrCode);
            response.setUpiId(settings.getUpiId());
            response.setAccountHolderName(
                    settings.getAccountHolderName());
            response.setInstructions(settings.getInstructions());
        }

        return response;
    }

    // CUSTOMER: SUBMIT UPI PAYMENT PROOF
    @Transactional
    public Order submitPaymentProof(
            Long orderId,
            String email,
            String upiTransactionId,
            MultipartFile paymentProof) {

        // FIND CUSTOMER
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Customer account not found."));

        // LOCK ORDER
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Order not found."));

        // VERIFY ORDER OWNERSHIP
        if (!user.getId().equals(order.getUserId())) {
            throw new IllegalArgumentException(
                    "You are not allowed to submit proof for this order.");
        }

        // ONLY UPI ORDERS
        if (!"UPI".equalsIgnoreCase(order.getPaymentMethod())) {
            throw new IllegalStateException(
                    "Payment proof is only required for UPI orders.");
        }

        // CHECK ORDER STATUS
        if (!"PLACED".equalsIgnoreCase(order.getStatus())
                || !"PENDING".equalsIgnoreCase(order.getPaymentStatus())) {

            throw new IllegalStateException(
                    "Payment proof cannot be submitted for this order.");
        }

        // PREVENT DUPLICATE SUBMISSION
        if ("SUBMITTED".equalsIgnoreCase(
                order.getPaymentProofStatus())) {

            throw new IllegalStateException(
                    "Payment proof has already been submitted.");
        }

        String transactionId = upiTransactionId == null
                ? ""
                : upiTransactionId.trim();

        boolean hasTransactionId = !transactionId.isBlank();

        boolean hasFile = paymentProof != null
                && !paymentProof.isEmpty();

        // REQUIRE AT LEAST ONE PROOF
        if (!hasTransactionId && !hasFile) {
            throw new IllegalArgumentException(
                    "Enter a UPI transaction ID or upload payment proof.");
        }

        // VALIDATE TRANSACTION ID
        if (hasTransactionId) {

            if (!transactionId.matches("[A-Za-z0-9]{6,30}")) {
                throw new IllegalArgumentException(
                        "Invalid UPI transaction ID. Use 6 to 30 letters or numbers.");
            }

            order.setUpiTransactionId(transactionId);
        }

        // UPLOAD FILE IF PROVIDED
        if (hasFile) {

            if (paymentProof.getSize() > 5 * 1024 * 1024) {
                throw new IllegalArgumentException(
                        "Payment proof must not exceed 5 MB.");
            }

            String originalName = paymentProof.getOriginalFilename();

            if (originalName == null || originalName.isBlank()) {
                throw new IllegalArgumentException(
                        "Invalid payment proof filename.");
            }

            String lowerName = originalName.toLowerCase();

            String extension;

            if (lowerName.endsWith(".jpg")
                    || lowerName.endsWith(".jpeg")) {
                extension = ".jpg";
            } else if (lowerName.endsWith(".png")) {
                extension = ".png";
            } else if (lowerName.endsWith(".pdf")) {
                extension = ".pdf";
            } else {
                throw new IllegalArgumentException(
                        "Only JPG, JPEG, PNG and PDF files are allowed.");
            }

            try {

                byte[] fileBytes = paymentProof.getBytes();

                if (!isValidPaymentProof(fileBytes, extension)) {
                    throw new IllegalArgumentException(
                            "The uploaded file content does not match its file type.");
                }

                Path uploadDirectory =
                        Path.of(paymentProofDirectory)
                                .toAbsolutePath()
                                .normalize();

                Files.createDirectories(uploadDirectory);

                String generatedFileName =
                        UUID.randomUUID().toString() + extension;

                Path destination =
                        uploadDirectory.resolve(generatedFileName)
                                .normalize();

                if (!destination.startsWith(uploadDirectory)) {
                    throw new IllegalStateException(
                            "Invalid upload location.");
                }

                Files.write(destination, fileBytes);

                // STORE GENERATED FILE NAME, NOT USER FILE NAME
                order.setPaymentProofFilePath(generatedFileName);

            } catch (IOException e) {

                throw new IllegalStateException(
                        "Unable to save payment proof. Please try again.");
            }
        }

        // UPDATE PAYMENT PROOF DETAILS
        order.setPaymentProofStatus("SUBMITTED");
        order.setPaymentProofSubmittedAt(LocalDateTime.now());

        Order savedOrder = orderRepository.save(order);

        String orderReference = String.format(
                java.util.Locale.ROOT,
                "BTM-%d-%06d",
                savedOrder.getOrderDate().getYear(),
                savedOrder.getId()
        );

        savedOrder.setOrderReference(orderReference);

        return orderRepository.save(savedOrder);
    }

    // VALIDATE ACTUAL FILE SIGNATURE
    private boolean isValidPaymentProof(
            byte[] data,
            String extension) {

        if (data == null || data.length < 4) {
            return false;
        }

        // JPEG
        if (".jpg".equals(extension)) {
            return (data[0] & 0xFF) == 0xFF
                    && (data[1] & 0xFF) == 0xD8
                    && (data[2] & 0xFF) == 0xFF;
        }

        // PNG
        if (".png".equals(extension)) {
            return data.length >= 8
                    && (data[0] & 0xFF) == 0x89
                    && data[1] == 0x50
                    && data[2] == 0x4E
                    && data[3] == 0x47
                    && data[4] == 0x0D
                    && data[5] == 0x0A
                    && data[6] == 0x1A
                    && data[7] == 0x0A;
        }

        // PDF
        if (".pdf".equals(extension)) {
            return data.length >= 5
                    && data[0] == '%'
                    && data[1] == 'P'
                    && data[2] == 'D'
                    && data[3] == 'F'
                    && data[4] == '-';
        }

        return false;
    }

    // GET ORDER ITEMS
    public List<OrderItem> getOrderItems(Long orderId) {
        return orderItemRepository.findByOrderId(orderId);
    }

    // DELETE ORDER
    @Transactional
    public void deleteOrder(Long id) {

        if (!orderRepository.existsById(id)) {
            throw new IllegalArgumentException("Order not found.");
        }

        throw new IllegalStateException(
                "Orders cannot be permanently deleted. Use order cancellation instead.");
    }

    // ADMIN: UPDATE ORDER STATUS
    @Transactional
    public Order updateOrderStatus(Long id, String newStatus) {

        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Order not found."));

        String currentStatus = order.getStatus();
        String paymentMethod = order.getPaymentMethod();
        String paymentStatus = order.getPaymentStatus();

        if ("CANCELLED".equals(currentStatus)) {
            throw new IllegalStateException(
                    "Cancelled orders cannot be updated.");
        }

        if (currentStatus.equals(newStatus)) {
            return order;
        }

        if ("CANCELLED".equals(newStatus)) {

            if (!"PLACED".equals(currentStatus)
                    && !"CONFIRMED".equals(currentStatus)) {

                throw new IllegalStateException(
                        "This order cannot be cancelled at this stage.");
            }

            if ("UPI".equals(paymentMethod)
                    && "PAID".equals(paymentStatus)) {

                throw new IllegalStateException(
                        "This UPI order is already paid. Process the refund before cancellation.");
            }

            restoreStock(order);
            order.setStatus("CANCELLED");

            if ("UPI".equals(paymentMethod)
                    && "PENDING".equals(paymentStatus)) {

                order.setPaymentStatus("FAILED");
            }

            return orderRepository.save(order);
        }

        if ("CONFIRMED".equals(newStatus)) {

            if (!"PLACED".equals(currentStatus)) {
                throw new IllegalStateException(
                        "Only placed orders can be confirmed.");
            }

            if ("UPI".equals(paymentMethod)
                    && !"PAID".equals(paymentStatus)) {

                throw new IllegalStateException(
                        "UPI payment must be verified before confirmation.");
            }
        }

        else if ("SHIPPED".equals(newStatus)) {

            if (!"CONFIRMED".equals(currentStatus)) {
                throw new IllegalStateException(
                        "Only confirmed orders can be shipped.");
            }
        }

        else if ("DELIVERED".equals(newStatus)) {

            if (!"SHIPPED".equals(currentStatus)) {
                throw new IllegalStateException(
                        "Only shipped orders can be delivered.");
            }
        }

        else {
            throw new IllegalArgumentException("Invalid order status.");
        }

        order.setStatus(newStatus);
        return orderRepository.save(order);
    }

 // ADMIN: UPDATE PAYMENT STATUS
    @Transactional
    public Order updatePaymentStatus(
            Long id,
            String newPaymentStatus) {

        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Order not found."));

        String method = order.getPaymentMethod();
        String currentPaymentStatus = order.getPaymentStatus();
        String currentOrderStatus = order.getStatus();

        newPaymentStatus = newPaymentStatus.trim().toUpperCase();

        if (!List.of("PENDING", "PAID", "FAILED", "REFUNDED")
                .contains(newPaymentStatus)) {
            throw new IllegalArgumentException(
                    "Invalid payment status.");
        }

        if (newPaymentStatus.equals(currentPaymentStatus)) {
            return order;
        }

        // PAID
        if ("PAID".equals(newPaymentStatus)) {

            if ("CANCELLED".equals(currentOrderStatus)) {
                throw new IllegalStateException(
                        "Cancelled orders cannot be marked as paid.");
            }

            if ("UPI".equals(method)) {

                if (!"PLACED".equals(currentOrderStatus)
                        || !"SUBMITTED".equals(order.getPaymentProofStatus())) {
                    throw new IllegalStateException(
                            "Verify submitted UPI payment proof before marking PAID.");
                }

                order.setPaymentProofStatus("VERIFIED");
                order.setPaymentVerifiedAt(LocalDateTime.now());
                order.setStatus("CONFIRMED");

            } else if ("COD".equals(method)) {

                if (!"DELIVERED".equals(currentOrderStatus)) {
                    throw new IllegalStateException(
                            "COD payment can be marked PAID only after delivery.");
                }

            } else {
                throw new IllegalStateException("Invalid payment method.");
            }

            order.setPaymentStatus("PAID");
        }

        // FAILED
        else if ("FAILED".equals(newPaymentStatus)) {

            if (!"UPI".equals(method)
                    || !"PENDING".equals(currentPaymentStatus)
                    || !"PLACED".equals(currentOrderStatus)
                    || !"SUBMITTED".equals(order.getPaymentProofStatus())) {

                throw new IllegalStateException(
                        "Only submitted pending UPI payments can be rejected.");
            }

            restoreStock(order);

            order.setPaymentStatus("FAILED");
            order.setPaymentProofStatus("REJECTED");
            order.setPaymentVerifiedAt(LocalDateTime.now());
            order.setStatus("CANCELLED");
        }

        // REFUNDED
        else if ("REFUNDED".equals(newPaymentStatus)) {

            if (!"PAID".equals(currentPaymentStatus)) {
                throw new IllegalStateException(
                        "Only paid orders can be marked as refunded.");
            }

            if (!"UPI".equals(method)) {
                throw new IllegalStateException(
                        "COD refunds must be handled and verified separately.");
            }

            if (!"PLACED".equals(currentOrderStatus)
                    && !"CONFIRMED".equals(currentOrderStatus)) {
                throw new IllegalStateException(
                        "UPI refunds are only available before dispatch.");
            }

            order.setPaymentStatus("REFUNDED");
            order.setPaymentVerifiedAt(LocalDateTime.now());
            order.setStatus("CANCELLED");
            restoreStock(order);
        }

        // PENDING
        else if ("PENDING".equals(newPaymentStatus)) {

            throw new IllegalStateException(
                    "Payment cannot be changed back to PENDING. Create a new order if another payment is required.");
        }

        return orderRepository.save(order);
    }
    // RESTORE STOCK WHEN AN ORDER IS CANCELLED, REJECTED, OR REFUNDED
    private void restoreStock(Order order) {

        List<OrderItem> items =
                orderItemRepository.findByOrderId(order.getId());

        for (OrderItem item : items) {

            Product product = productRepository
                    .findByIdForUpdate(item.getProductId())
                    .orElseThrow(() -> new IllegalStateException(
                            "Product not found while restoring stock."));

            product.setStock(
                    product.getStock() + item.getQuantity());
        }
    }

    // LEGACY METHOD
    @Transactional
    public Order saveOrder(Order order, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found."));

        order.setId(null);
        order.setUserId(user.getId());
        order.setOrderDate(LocalDateTime.now());
        order.setStatus("PLACED");
        order.setPaymentStatus("PENDING");

        return orderRepository.save(order);
    }

    // LEGACY METHOD
    public OrderItem saveOrderItem(OrderItem orderItem) {
        return orderItemRepository.save(orderItem);
    }
 // ADMIN: VIEW CUSTOMER PAYMENT PROOF
    public Resource getPaymentProof(Long orderId) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Order not found."));

        String fileName = order.getPaymentProofFilePath();

        if (fileName == null || fileName.isBlank()) {
            throw new IllegalStateException(
                    "No payment proof uploaded for this order.");
        }

        // Only accept generated UUID filenames
        if (!fileName.matches(
                "[a-fA-F0-9-]{36}\\.(jpg|png|pdf)")) {

            throw new IllegalStateException(
                    "Invalid payment proof file.");
        }

        Path uploadDirectory = Paths.get(paymentProofDirectory)
                .toAbsolutePath()
                .normalize();

        Path filePath = uploadDirectory.resolve(fileName)
                .normalize();

        if (!filePath.startsWith(uploadDirectory)
                || !Files.exists(filePath)
                || !Files.isRegularFile(filePath)
                || !Files.isReadable(filePath)) {

            throw new IllegalStateException(
                    "Payment proof file not found.");
        }

        return new FileSystemResource(filePath);
    }
}
