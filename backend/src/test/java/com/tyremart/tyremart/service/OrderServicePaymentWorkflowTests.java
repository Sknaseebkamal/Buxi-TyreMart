package com.tyremart.tyremart.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.tyremart.tyremart.entity.Order;
import com.tyremart.tyremart.entity.OrderItem;
import com.tyremart.tyremart.entity.Product;
import com.tyremart.tyremart.repository.OrderItemRepository;
import com.tyremart.tyremart.repository.OrderRepository;
import com.tyremart.tyremart.repository.ProductRepository;
import com.tyremart.tyremart.repository.UserRepository;

class OrderServicePaymentWorkflowTests {

    private final OrderRepository orderRepository =
            org.mockito.Mockito.mock(OrderRepository.class);
    private final UserRepository userRepository =
            org.mockito.Mockito.mock(UserRepository.class);
    private final OrderItemRepository orderItemRepository =
            org.mockito.Mockito.mock(OrderItemRepository.class);
    private final ProductRepository productRepository =
            org.mockito.Mockito.mock(ProductRepository.class);
    private final PaymentSettingsService paymentSettingsService =
            org.mockito.Mockito.mock(PaymentSettingsService.class);
    private final UpiQrCodeService upiQrCodeService =
            org.mockito.Mockito.mock(UpiQrCodeService.class);
    private final OrderService orderService = new OrderService(
            orderRepository,
            userRepository,
            orderItemRepository,
            productRepository,
            paymentSettingsService,
            upiQrCodeService);

    @Test
    void recordingCompletedPreDispatchRefundCancelsOrderAndRestoresStock() {
        Order order = order(1L, "PLACED");
        OrderItem item = new OrderItem();
        item.setOrderId(1L);
        item.setProductId(7L);
        item.setQuantity(2);
        Product product = new Product();
        product.setId(7L);
        product.setStock(3);

        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));
        when(orderItemRepository.findByOrderId(1L))
                .thenReturn(List.of(item));
        when(productRepository.findByIdForUpdate(7L))
                .thenReturn(Optional.of(product));
        when(orderRepository.save(order)).thenReturn(order);

        Order updated = orderService.updatePaymentStatus(1L, "REFUNDED");

        assertEquals("REFUNDED", updated.getPaymentStatus());
        assertEquals("CANCELLED", updated.getStatus());
        assertEquals(5, product.getStock());
        verify(orderRepository).save(order);
    }

    @Test
    void refundAfterDispatchIsRejectedWithoutRestoringStock() {
        Order order = order(1L, "SHIPPED");
        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));

        assertThrows(
                IllegalStateException.class,
                () -> orderService.updatePaymentStatus(1L, "REFUNDED"));

        verify(orderRepository, never()).save(any(Order.class));
        verify(orderItemRepository, never()).findByOrderId(anyLong());
        verify(productRepository, never()).findByIdForUpdate(anyLong());
    }

    @Test
    void rejectingSubmittedUpiPaymentCancelsOrderAndRestoresStock() {
        Order order = order(1L, "PLACED");
        order.setPaymentStatus("PENDING");
        order.setPaymentProofStatus("SUBMITTED");
        OrderItem item = new OrderItem();
        item.setOrderId(1L);
        item.setProductId(7L);
        item.setQuantity(1);
        Product product = new Product();
        product.setId(7L);
        product.setStock(3);

        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));
        when(orderItemRepository.findByOrderId(1L))
                .thenReturn(List.of(item));
        when(productRepository.findByIdForUpdate(7L))
                .thenReturn(Optional.of(product));
        when(orderRepository.save(order)).thenReturn(order);

        Order updated = orderService.updatePaymentStatus(1L, "FAILED");

        assertEquals("FAILED", updated.getPaymentStatus());
        assertEquals("REJECTED", updated.getPaymentProofStatus());
        assertEquals("CANCELLED", updated.getStatus());
        assertEquals(4, product.getStock());
    }

    @Test
    void codPaymentCannotBeRecordedBeforeDelivery() {
        Order order = order(1L, "SHIPPED");
        order.setPaymentMethod("COD");
        order.setPaymentStatus("PENDING");
        order.setPaymentProofStatus("NOT_REQUIRED");
        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));

        assertThrows(
                IllegalStateException.class,
                () -> orderService.updatePaymentStatus(1L, "PAID"));

        verify(orderRepository, never()).save(any(Order.class));
    }

    @Test
    void codPaymentCanBeRecordedAfterDelivery() {
        Order order = order(1L, "DELIVERED");
        order.setPaymentMethod("COD");
        order.setPaymentStatus("PENDING");
        order.setPaymentProofStatus("NOT_REQUIRED");
        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));
        when(orderRepository.save(order)).thenReturn(order);

        Order updated = orderService.updatePaymentStatus(1L, "PAID");

        assertEquals("PAID", updated.getPaymentStatus());
        assertEquals("DELIVERED", updated.getStatus());
    }

    private Order order(Long id, String status) {
        Order order = new Order();
        order.setId(id);
        order.setPaymentMethod("UPI");
        order.setPaymentStatus("PAID");
        order.setPaymentProofStatus("VERIFIED");
        order.setStatus(status);
        return order;
    }
}
