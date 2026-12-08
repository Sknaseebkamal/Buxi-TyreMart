package com.tyremart.tyremart.controller;
import java.util.Map;
import java.util.LinkedHashMap;
import org.springframework.http.ResponseEntity;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import com.tyremart.tyremart.entity.Product;
import com.tyremart.tyremart.service.ProductService;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    // Get all products
    @GetMapping
    public List<Product> getAllProducts() {
        return productService.getAllProducts();
    }

    // Search products by name
    @GetMapping("/search")
    public List<Product> searchProducts(@RequestParam String name) {
        return productService.searchProducts(name);
    }

    // Filter by brand
    @GetMapping("/filter")
    public List<Product> filterByBrand(@RequestParam String brand) {
        return productService.filterByBrand(brand);
    }

    // Filter by vehicle type
    @GetMapping("/filter/vehicle")
    public List<Product> filterByVehicleType(
            @RequestParam String vehicleType) {

        return productService.filterByVehicleType(vehicleType);
    }

    // Filter by maximum price
    @GetMapping("/filter/price")
    public List<Product> filterByMaxPrice(
            @RequestParam double maxPrice) {

        return productService.filterByMaxPrice(maxPrice);
    }

    // Combined filter
    @GetMapping("/filter/combined")
    public List<Product> filterProducts(
            @RequestParam String brand,
            @RequestParam String vehicleType,
            @RequestParam double maxPrice) {

        return productService.filterProducts(
                brand,
                vehicleType,
                maxPrice
        );
    }

    // Get product by ID
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getProductById(
            @PathVariable Long id) {

        Product product = productService.getProductById(id);

        if (product == null) {
            return ResponseEntity.notFound().build();
        }

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", product.getId());
        response.put("name", product.getName());
        response.put("brand", product.getBrand());
        response.put("vehicleType", product.getVehicleType());
        response.put("price", product.getPrice());
        response.put("stock", product.getStock());
        response.put("imageUrl", product.getImageUrl());

        return ResponseEntity.ok(response);
    }
    // Add product
    @PostMapping
    public Product addProduct(
            @Valid @RequestBody Product product) {

        return productService.saveProduct(product);
    }

    // Update product
    @PutMapping("/{id}")
    public Product updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody Product product) {

        product.setId(id);

        return productService.saveProduct(product);
    }

    // Delete product
    @DeleteMapping("/{id}")
    public String deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);

        return "Product deleted successfully";
    }
}