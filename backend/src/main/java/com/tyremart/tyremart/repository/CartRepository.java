package com.tyremart.tyremart.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tyremart.tyremart.entity.Cart;

public interface CartRepository extends JpaRepository<Cart, Long> {

    List<Cart> findByUserId(Long userId);

}