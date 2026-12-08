package com.tyremart.tyremart.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.tyremart.tyremart.entity.Cart;
import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.CartRepository;
import com.tyremart.tyremart.repository.UserRepository;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final UserRepository userRepository;

    public CartService(
            CartRepository cartRepository,
            UserRepository userRepository) {

        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    // Get carts belonging to logged-in user
    public List<Cart> getMyCarts(String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return List.of();
        }

        return cartRepository.findByUserId(user.getId());
    }

    // Get one cart only if it belongs to logged-in user
    public Cart getMyCart(Long id, String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return null;
        }

        Cart cart = cartRepository
                .findById(id)
                .orElse(null);

        if (cart == null) {
            return null;
        }

        if (!cart.getUserId().equals(user.getId())) {
            return null;
        }

        return cart;
    }

    // Create cart for logged-in user
    public Cart saveCart(Cart cart, String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return null;
        }

        // Always use logged-in user's ID
        cart.setUserId(user.getId());

        return cartRepository.save(cart);
    }

    // Delete only user's own cart
    public boolean deleteMyCart(Long id, String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return false;
        }

        Cart cart = cartRepository
                .findById(id)
                .orElse(null);

        if (cart == null) {
            return false;
        }

        if (!cart.getUserId().equals(user.getId())) {
            return false;
        }

        cartRepository.deleteById(id);

        return true;
    }
}