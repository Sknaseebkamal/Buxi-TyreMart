package com.tyremart.tyremart.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Column;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "order_reference", unique = true, length = 30)
    private String orderReference;

    private Long userId;

    private String customerName;

    private String mobile;

    private String email;

    private String address;

    private String city;

    private String pincode;

    private double totalAmount;

    private String status;

    private String paymentStatus;

    private String paymentMethod;

    private LocalDateTime orderDate;

    // UPI PAYMENT PROOF DETAILS

    @Column(length = 30)
    private String upiTransactionId;

    @Column(length = 500)
    private String paymentProofFilePath;

    private String paymentProofStatus;

    private LocalDateTime paymentProofSubmittedAt;

    private LocalDateTime paymentVerifiedAt;

    @Column(length = 500)
    private String paymentAdminRemarks;

    public Order() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }
    public String getOrderReference() {
        return orderReference;
    }

    public void setOrderReference(String orderReference) {
        this.orderReference = orderReference;
    }
    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getMobile() {
        return mobile;
    }

    public void setMobile(String mobile) {
        this.mobile = mobile;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getPincode() {
        return pincode;
    }

    public void setPincode(String pincode) {
        this.pincode = pincode;
    }

    public double getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(double totalAmount) {
        this.totalAmount = totalAmount;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public LocalDateTime getOrderDate() {
        return orderDate;
    }

    public void setOrderDate(LocalDateTime orderDate) {
        this.orderDate = orderDate;
    }

    // UPI PAYMENT PROOF GETTERS AND SETTERS

    public String getUpiTransactionId() {
        return upiTransactionId;
    }

    public void setUpiTransactionId(String upiTransactionId) {
        this.upiTransactionId = upiTransactionId;
    }

    public String getPaymentProofFilePath() {
        return paymentProofFilePath;
    }

    public void setPaymentProofFilePath(String paymentProofFilePath) {
        this.paymentProofFilePath = paymentProofFilePath;
    }

    public String getPaymentProofStatus() {
        return paymentProofStatus;
    }

    public void setPaymentProofStatus(String paymentProofStatus) {
        this.paymentProofStatus = paymentProofStatus;
    }

    public LocalDateTime getPaymentProofSubmittedAt() {
        return paymentProofSubmittedAt;
    }

    public void setPaymentProofSubmittedAt(
            LocalDateTime paymentProofSubmittedAt) {
        this.paymentProofSubmittedAt = paymentProofSubmittedAt;
    }

    public LocalDateTime getPaymentVerifiedAt() {
        return paymentVerifiedAt;
    }

    public void setPaymentVerifiedAt(LocalDateTime paymentVerifiedAt) {
        this.paymentVerifiedAt = paymentVerifiedAt;
    }

    public String getPaymentAdminRemarks() {
        return paymentAdminRemarks;
    }

    public void setPaymentAdminRemarks(String paymentAdminRemarks) {
        this.paymentAdminRemarks = paymentAdminRemarks;
    }
}