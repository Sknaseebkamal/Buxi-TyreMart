package com.tyremart.tyremart.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.tyremart.tyremart.entity.Cart;
import com.tyremart.tyremart.entity.CartItem;
import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.CartItemRepository;
import com.tyremart.tyremart.repository.CartRepository;
import com.tyremart.tyremart.repository.UserRepository;

@Service
public class CartItemService {

    private final CartItemRepository cartItemRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;

    public CartItemService(
            CartItemRepository cartItemRepository,
            CartRepository cartRepository,
            UserRepository userRepository) {

        this.cartItemRepository = cartItemRepository;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    // Get items from the logged-in user's cart
    public List<CartItem> getMyCartItems(String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return List.of();
        }

        List<Cart> carts = cartRepository.findByUserId(user.getId());

        List<CartItem> result = new java.util.ArrayList<>();

        for (Cart cart : carts) {
            result.addAll(
                cartItemRepository.findByCartId(cart.getId())
            );
        }

        return result;
    }

    // Get one cart item only if it belongs to logged-in user
    public CartItem getMyCartItem(Long id, String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return null;
        }

        CartItem cartItem = cartItemRepository
                .findById(id)
                .orElse(null);

        if (cartItem == null) {
            return null;
        }

        Cart cart = cartRepository
                .findById(cartItem.getCartId())
                .orElse(null);

        if (cart == null) {
            return null;
        }

        if (!cart.getUserId().equals(user.getId())) {
            return null;
        }

        return cartItem;
    }

    // Add item only to the logged-in user's cart
    public CartItem saveCartItem(
            CartItem cartItem,
            String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return null;
        }

        Cart cart = cartRepository
                .findById(cartItem.getCartId())
                .orElse(null);

        if (cart == null) {
            return null;
        }

        if (!cart.getUserId().equals(user.getId())) {
            return null;
        }

        return cartItemRepository.save(cartItem);
    }

    // Update only user's own cart item
    public CartItem updateCartItem(
            Long id,
            CartItem cartItem,
            String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return null;
        }

        CartItem existingItem = cartItemRepository
                .findById(id)
                .orElse(null);

        if (existingItem == null) {
            return null;
        }

        Cart cart = cartRepository
                .findById(existingItem.getCartId())
                .orElse(null);

        if (cart == null) {
            return null;
        }

        if (!cart.getUserId().equals(user.getId())) {
            return null;
        }

        cartItem.setId(id);
        cartItem.setCartId(existingItem.getCartId());

        return cartItemRepository.save(cartItem);
    }

    // Delete only user's own cart item
    public boolean deleteMyCartItem(
            Long id,
            String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return false;
        }

        CartItem cartItem = cartItemRepository
                .findById(id)
                .orElse(null);

        if (cartItem == null) {
            return false;
        }

        Cart cart = cartRepository
                .findById(cartItem.getCartId())
                .orElse(null);

        if (cart == null) {
            return false;
        }

        if (!cart.getUserId().equals(user.getId())) {
            return false;
        }

        cartItemRepository.deleteById(id);

        return true;
    }
}