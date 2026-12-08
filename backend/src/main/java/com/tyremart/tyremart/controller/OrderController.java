package com.tyremart.tyremart.controller;

import java.util.List;
import java.util.Locale;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.tyremart.tyremart.dto.CheckoutRequest;
import com.tyremart.tyremart.dto.CheckoutResponse;
import com.tyremart.tyremart.entity.Order;
import com.tyremart.tyremart.service.OrderService;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }
 // ADMIN: VIEW CUSTOMER PAYMENT PROOF
    @GetMapping("/{id}/payment-proof")
    public ResponseEntity<?> getPaymentProof(
            @PathVariable Long id,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only Admin can view payment proof.");
        }

        try {

            Resource resource = orderService.getPaymentProof(id);

            String fileName = resource.getFilename();

            MediaType mediaType = MediaType.APPLICATION_PDF;

            if (fileName != null) {
                String lowerName = fileName.toLowerCase();

                if (lowerName.endsWith(".jpg")
                        || lowerName.endsWith(".jpeg")) {
                    mediaType = MediaType.IMAGE_JPEG;
                } else if (lowerName.endsWith(".png")) {
                    mediaType = MediaType.IMAGE_PNG;
                }
            }

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "inline; filename=\"" + fileName + "\"")
                    .body(resource);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());

        } catch (IllegalStateException e) {

            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }
    // CHECK ADMIN ROLE
    private boolean isAdmin(Authentication authentication) {

        return authentication != null
                && authentication.getAuthorities()
                        .stream()
                        .anyMatch(a ->
                                a.getAuthority().equals("ROLE_ADMIN"));
    }

    // ADMIN: VIEW ALL ORDERS
    // CUSTOMER: VIEW OWN ORDERS
    @GetMapping
    public ResponseEntity<List<Order>> getOrders(
            Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .build();
        }

        if (isAdmin(authentication)) {
            return ResponseEntity.ok(
                    orderService.getAllOrders()
            );
        }

        return ResponseEntity.ok(
                orderService.getMyOrders(authentication.getName())
        );
    }

    // GET SINGLE ORDER
    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrderById(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .build();
        }

        Order order = orderService.getOrderById(id);

        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        if (isAdmin(authentication)) {
            return ResponseEntity.ok(order);
        }

        boolean ownsOrder = orderService
                .getMyOrders(authentication.getName())
                .stream()
                .anyMatch(o -> o.getId().equals(id));

        if (!ownsOrder) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .build();
        }

        return ResponseEntity.ok(order);
    }

    // CUSTOMER: SECURE CHECKOUT
    @PostMapping("/checkout")
    public ResponseEntity<?> checkout(
            @RequestBody CheckoutRequest request,
            Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login before checkout.");
        }

        try {

            CheckoutResponse response = orderService.checkout(
                    request,
                    authentication.getName()
            );

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());

        } catch (IllegalStateException e) {

            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(e.getMessage());

        } catch (Exception e) {

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Checkout failed. Please try again.");
        }
    }

    // ADMIN: DELETE ORDER
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteOrder(
            @PathVariable Long id,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only Admin can access this operation.");
        }

        try {

            orderService.deleteOrder(id);

            return ResponseEntity.ok(
                    "Order deleted successfully."
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());

        } catch (IllegalStateException e) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(e.getMessage());
        }
    }

    // ADMIN: UPDATE ORDER STATUS
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateOrderStatus(
            @PathVariable Long id,
            @RequestParam String status,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only Admin can update order status.");
        }

        try {

            String normalizedStatus =
                    status.trim().toUpperCase(Locale.ROOT);

            Order updatedOrder =
                    orderService.updateOrderStatus(
                            id,
                            normalizedStatus
                    );

            return ResponseEntity.ok(updatedOrder);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());

        } catch (IllegalStateException e) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(e.getMessage());
        }
    }

    // ADMIN: VERIFY PAYMENT OR RECORD COD COLLECTION
    @PutMapping("/{id}/payment-status")
    public ResponseEntity<?> updatePaymentStatus(
            @PathVariable Long id,
            @RequestParam String paymentStatus,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only Admin can update payment status.");
        }

        try {

            String normalizedStatus =
                    paymentStatus.trim().toUpperCase(Locale.ROOT);

            Order updatedOrder =
                    orderService.updatePaymentStatus(
                            id,
                            normalizedStatus
                    );

            return ResponseEntity.ok(updatedOrder);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());

        } catch (IllegalStateException e) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(e.getMessage());
        }
    }

    // CUSTOMER: SUBMIT UPI PAYMENT PROOF
    @PostMapping(
            value = "/{id}/payment-proof",
            consumes = "multipart/form-data"
    )
    public ResponseEntity<?> submitPaymentProof(
            @PathVariable Long id,
            @RequestParam(required = false) String upiTransactionId,
            @RequestPart(required = false) MultipartFile paymentProof,
            Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please login before submitting payment proof.");
        }

        if (isAdmin(authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Only customers can submit payment proof.");
        }

        try {

            Order updatedOrder =
                    orderService.submitPaymentProof(
                            id,
                            authentication.getName(),
                            upiTransactionId,
                            paymentProof
                    );

            return ResponseEntity.ok(updatedOrder);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());

        } catch (IllegalStateException e) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(e.getMessage());
        }
    }
}