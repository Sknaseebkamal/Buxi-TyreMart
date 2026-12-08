package com.tyremart.tyremart.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.tyremart.tyremart.entity.Product;

public interface ProductRepository extends JpaRepository<Product, Long> {

    // Search by product name
    List<Product> findByNameContainingIgnoreCase(String name);

    // Filter by brand
    List<Product> findByBrandIgnoreCase(String brand);

    // Filter by vehicle type
    List<Product> findByVehicleTypeIgnoreCase(String vehicleType);

    // Filter by maximum price
    List<Product> findByPriceLessThanEqual(double maxPrice);

    // Combined filter
    List<Product> findByBrandIgnoreCaseAndVehicleTypeIgnoreCaseAndPriceLessThanEqual(
            String brand,
            String vehicleType,
            double maxPrice
    );

    // Lock product while checking and reducing stock during checkout
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);
}