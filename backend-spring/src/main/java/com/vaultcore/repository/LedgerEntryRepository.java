package com.vaultcore.repository;

import com.vaultcore.entity.Account;
import com.vaultcore.entity.LedgerEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {
    
    List<LedgerEntry> findByTransactionId(String transactionId);
    
    Page<LedgerEntry> findByAccountOrderByCreatedAtDesc(Account account, Pageable pageable);
    
    @Query("SELECT l FROM LedgerEntry l WHERE l.account = :account AND l.createdAt BETWEEN :start AND :end ORDER BY l.createdAt DESC")
    List<LedgerEntry> findByAccountAndDateRange(
        @Param("account") Account account,
        @Param("start") LocalDateTime start,
        @Param("end") LocalDateTime end
    );
}
