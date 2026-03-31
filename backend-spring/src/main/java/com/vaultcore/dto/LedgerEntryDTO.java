package com.vaultcore.dto;

import com.vaultcore.entity.LedgerEntry;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LedgerEntryDTO {
    private Long id;
    private String transactionId;
    private String accountNumber;
    private String entryType;
    private BigDecimal amount;
    private BigDecimal balanceAfter;
    private String description;
    private String referenceNumber;
    private LocalDateTime createdAt;
    
    public static LedgerEntryDTO fromEntity(LedgerEntry entry) {
        return LedgerEntryDTO.builder()
                .id(entry.getId())
                .transactionId(entry.getTransactionId())
                .accountNumber(entry.getAccount().getAccountNumber())
                .entryType(entry.getEntryType().name())
                .amount(entry.getAmount())
                .balanceAfter(entry.getBalanceAfter())
                .description(entry.getDescription())
                .referenceNumber(entry.getReferenceNumber())
                .createdAt(entry.getCreatedAt())
                .build();
    }
}
