package com.tyremart.tyremart.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tyremart.tyremart.entity.Category;

public interface CategoryRepository extends JpaRepository<Category, Long> {

}