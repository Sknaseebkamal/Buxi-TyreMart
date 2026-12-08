package com.tyremart.tyremart.repository;
import com.tyremart.tyremart.repository.OrderItemRepository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tyremart.tyremart.entity.OrderItem;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);

}