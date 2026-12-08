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

import com.tyremart.tyremart.entity.Cart;
import com.tyremart.tyremart.service.CartService;

@RestController
@RequestMapping("/api/carts")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    // Get only logged-in user's carts
    @GetMapping
    public List<Cart> getMyCarts(
            Authentication authentication) {

        String email = authentication.getName();

        return cartService.getMyCarts(email);
    }

    // Get only logged-in user's cart
    @GetMapping("/{id}")
    public ResponseEntity<Cart> getMyCart(
            @PathVariable Long id,
            Authentication authentication) {

        String email = authentication.getName();

        Cart cart = cartService.getMyCart(id, email);

        if (cart == null) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        return ResponseEntity.ok(cart);
    }

    // Create cart for logged-in user
    @PostMapping
    public ResponseEntity<Cart> addCart(
            @RequestBody Cart cart,
            Authentication authentication) {

        String email = authentication.getName();

        Cart savedCart = cartService.saveCart(cart, email);

        if (savedCart == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .build();
        }

        return ResponseEntity.ok(savedCart);
    }

    // Delete only logged-in user's cart
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCart(
            @PathVariable Long id,
            Authentication authentication) {

        String email = authentication.getName();

        boolean deleted =
                cartService.deleteMyCart(id, email);

        if (!deleted) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body("You cannot delete this cart");
        }

        return ResponseEntity.ok(
                "Cart deleted successfully"
        );
    }
}