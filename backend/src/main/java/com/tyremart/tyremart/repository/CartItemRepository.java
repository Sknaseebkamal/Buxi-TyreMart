package com.tyremart.tyremart.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tyremart.tyremart.entity.CartItem;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    List<CartItem> findByCartId(Long cartId);

}