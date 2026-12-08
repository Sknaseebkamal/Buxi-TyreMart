package com.tyremart.tyremart.controller;

import java.util.List;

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
import org.springframework.web.bind.annotation.RestController;

import com.tyremart.tyremart.entity.CartItem;
import com.tyremart.tyremart.service.CartItemService;

@RestController
@RequestMapping("/api/cart-items")
public class CartItemController {

    private final CartItemService cartItemService;

    public CartItemController(CartItemService cartItemService) {
        this.cartItemService = cartItemService;
    }

    // Get only logged-in user's cart items
    @GetMapping
    public List<CartItem> getMyCartItems(
            Authentication authentication) {

        String email = authentication.getName();

        return cartItemService.getMyCartItems(email);
    }

    // Get one cart item
    @GetMapping("/{id}")
    public ResponseEntity<CartItem> getCartItemById(
            @PathVariable Long id,
            Authentication authentication) {

        String email = authentication.getName();

        CartItem cartItem =
                cartItemService.getMyCartItem(id, email);

        if (cartItem == null) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        return ResponseEntity.ok(cartItem);
    }

    // Add item to user's own cart
    @PostMapping
    public ResponseEntity<CartItem> addCartItem(
            @RequestBody CartItem cartItem,
            Authentication authentication) {

        String email = authentication.getName();

        CartItem savedItem =
                cartItemService.saveCartItem(cartItem, email);

        if (savedItem == null) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        return ResponseEntity.ok(savedItem);
    }

    // Update user's own cart item
    @PutMapping("/{id}")
    public ResponseEntity<CartItem> updateCartItem(
            @PathVariable Long id,
            @RequestBody CartItem cartItem,
            Authentication authentication) {

        String email = authentication.getName();

        CartItem updatedItem =
                cartItemService.updateCartItem(
                        id,
                        cartItem,
                        email
                );

        if (updatedItem == null) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        return ResponseEntity.ok(updatedItem);
    }

    // Delete user's own cart item
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCartItem(
            @PathVariable Long id,
            Authentication authentication) {

        String email = authentication.getName();

        boolean deleted =
                cartItemService.deleteMyCartItem(
                        id,
                        email
                );

        if (!deleted) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body("You cannot delete this cart item");
        }

        return ResponseEntity.ok(
                "Cart item deleted successfully"
        );
    }
}