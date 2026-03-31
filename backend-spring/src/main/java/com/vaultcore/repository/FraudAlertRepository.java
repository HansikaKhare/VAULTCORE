package com.vaultcore.repository;

import com.vaultcore.entity.FraudAlert;
import com.vaultcore.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FraudAlertRepository extends JpaRepository<FraudAlert, Long> {
    
    Page<FraudAlert> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);
    
    Optional<FraudAlert> findByTransactionIdAndStatus(String transactionId, FraudAlert.AlertStatus status);
    
    Optional<FraudAlert> findByVerificationCodeAndStatus(String code, FraudAlert.AlertStatus status);
}
