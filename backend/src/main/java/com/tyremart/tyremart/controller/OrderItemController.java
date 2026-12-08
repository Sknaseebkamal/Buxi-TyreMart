package com.tyremart.tyremart.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tyremart.tyremart.entity.OrderItem;
import com.tyremart.tyremart.service.OrderItemService;

@RestController
@RequestMapping("/api/order-items")
public class OrderItemController {

    private final OrderItemService orderItemService;

    public OrderItemController(OrderItemService orderItemService) {
        this.orderItemService = orderItemService;
    }

    // Get order items
    @GetMapping
    public List<OrderItem> getOrderItems(
            Authentication authentication) {

        boolean isAdmin = authentication.getAuthorities()
                .stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (isAdmin) {
            return orderItemService.getAllOrderItems();
        }

        return orderItemService.getMyOrderItems(
                authentication.getName()
        );
    }

    // Get one order item
    @GetMapping("/{id}")
    public ResponseEntity<OrderItem> getOrderItemById(
            @PathVariable Long id,
            Authentication authentication) {

        boolean isAdmin = authentication.getAuthorities()
                .stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (isAdmin) {

            OrderItem item =
                    orderItemService.getOrderItemById(id);

            if (item == null) {
                return ResponseEntity
                        .notFound()
                        .build();
            }

            return ResponseEntity.ok(item);
        }

        OrderItem item =
                orderItemService.getMyOrderItem(
                        id,
                        authentication.getName()
                );

        if (item == null) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        return ResponseEntity.ok(item);
    }

    // Add order item
    @PostMapping
    public ResponseEntity<OrderItem> addOrderItem(
            @RequestBody OrderItem orderItem,
            Authentication authentication) {

        boolean isAdmin = authentication.getAuthorities()
                .stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (isAdmin) {

            return ResponseEntity.ok(
                    orderItemService.saveOrderItemAsAdmin(
                            orderItem
                    )
            );
        }

        OrderItem savedItem =
                orderItemService.saveOrderItem(
                        orderItem,
                        authentication.getName()
                );

        if (savedItem == null) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        return ResponseEntity.ok(savedItem);
    }

    // Delete order item
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteOrderItem(
            @PathVariable Long id,
            Authentication authentication) {

        boolean isAdmin = authentication.getAuthorities()
                .stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (isAdmin) {

            orderItemService.deleteOrderItem(id);

            return ResponseEntity.ok(
                    "Order item deleted successfully"
            );
        }

        boolean deleted =
                orderItemService.deleteMyOrderItem(
                        id,
                        authentication.getName()
                );

        if (!deleted) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body("You cannot delete this order item");
        }

        return ResponseEntity.ok(
                "Order item deleted successfully"
        );
    }
}