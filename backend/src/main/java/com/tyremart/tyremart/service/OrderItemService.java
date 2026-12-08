package com.tyremart.tyremart.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.tyremart.tyremart.entity.Order;
import com.tyremart.tyremart.entity.OrderItem;
import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.OrderItemRepository;
import com.tyremart.tyremart.repository.OrderRepository;
import com.tyremart.tyremart.repository.UserRepository;

@Service
public class OrderItemService {

    private final OrderItemRepository orderItemRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public OrderItemService(
            OrderItemRepository orderItemRepository,
            OrderRepository orderRepository,
            UserRepository userRepository) {

        this.orderItemRepository = orderItemRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    // ADMIN: Get all order items
    public List<OrderItem> getAllOrderItems() {
        return orderItemRepository.findAll();
    }

    // ADMIN: Get any order item by ID
    public OrderItem getOrderItemById(Long id) {
        return orderItemRepository
                .findById(id)
                .orElse(null);
    }

    // CUSTOMER: Get only their own order items
    public List<OrderItem> getMyOrderItems(String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return List.of();
        }

        List<Order> orders =
                orderRepository.findByUserId(user.getId());

        List<OrderItem> result = new ArrayList<>();

        for (Order order : orders) {

            result.addAll(
                    orderItemRepository
                            .findByOrderId(order.getId())
            );
        }

        return result;
    }

    // CUSTOMER: Get one order item only if it belongs to them
    public OrderItem getMyOrderItem(
            Long id,
            String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return null;
        }

        OrderItem orderItem =
                orderItemRepository
                        .findById(id)
                        .orElse(null);

        if (orderItem == null) {
            return null;
        }

        Order order =
                orderRepository
                        .findById(orderItem.getOrderId())
                        .orElse(null);

        if (order == null) {
            return null;
        }

        if (!order.getUserId().equals(user.getId())) {
            return null;
        }

        return orderItem;
    }

    // ADMIN: Save any order item
    public OrderItem saveOrderItemAsAdmin(
            OrderItem orderItem) {

        return orderItemRepository.save(orderItem);
    }

    // CUSTOMER: Save only to their own order
    public OrderItem saveOrderItem(
            OrderItem orderItem,
            String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return null;
        }

        Order order =
                orderRepository
                        .findById(orderItem.getOrderId())
                        .orElse(null);

        if (order == null) {
            return null;
        }

        if (!order.getUserId().equals(user.getId())) {
            return null;
        }

        return orderItemRepository.save(orderItem);
    }

    // ADMIN: Delete any order item
    public void deleteOrderItem(Long id) {

        if (orderItemRepository.existsById(id)) {
            orderItemRepository.deleteById(id);
        }
    }

    // CUSTOMER: Delete only their own order item
    public boolean deleteMyOrderItem(
            Long id,
            String email) {

        User user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null) {
            return false;
        }

        OrderItem orderItem =
                orderItemRepository
                        .findById(id)
                        .orElse(null);

        if (orderItem == null) {
            return false;
        }

        Order order =
                orderRepository
                        .findById(orderItem.getOrderId())
                        .orElse(null);

        if (order == null) {
            return false;
        }

        if (!order.getUserId().equals(user.getId())) {
            return false;
        }

        orderItemRepository.deleteById(id);

        return true;
    }
}