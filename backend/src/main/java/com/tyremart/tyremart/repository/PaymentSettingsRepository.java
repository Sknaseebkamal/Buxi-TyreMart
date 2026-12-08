package com.tyremart.tyremart.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.tyremart.tyremart.entity.PaymentSettings;

@Repository
public interface PaymentSettingsRepository extends JpaRepository<PaymentSettings, Long> {

    Optional<PaymentSettings> findFirstByOrderByIdAsc();

}