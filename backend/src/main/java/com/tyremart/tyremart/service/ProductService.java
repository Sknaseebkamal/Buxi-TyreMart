package com.tyremart.tyremart.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tyremart.tyremart.entity.Product;
import com.tyremart.tyremart.repository.ProductRepository;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id).orElse(null);
    }

    public Product saveProduct(Product product) {
        return productRepository.save(product);
    }

    public void deleteProduct(Long id) {
        productRepository.deleteById(id);
    }

    public List<Product> searchProducts(String name) {
        return productRepository.findByNameContainingIgnoreCase(name);
    }

    public List<Product> filterByBrand(String brand) {
        return productRepository.findByBrandIgnoreCase(brand);
    }

    public List<Product> filterByVehicleType(String vehicleType) {
        return productRepository.findByVehicleTypeIgnoreCase(vehicleType);
    }

    public List<Product> filterByMaxPrice(double maxPrice) {
        return productRepository.findByPriceLessThanEqual(maxPrice);
    }

    public List<Product> filterProducts(
            String brand,
            String vehicleType,
            double maxPrice) {

        return productRepository
                .findByBrandIgnoreCaseAndVehicleTypeIgnoreCaseAndPriceLessThanEqual(
                        brand, vehicleType, maxPrice);
    }
}