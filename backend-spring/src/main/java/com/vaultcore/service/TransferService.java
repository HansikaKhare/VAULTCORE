package com.vaultcore.service;

import com.vaultcore.dto.LedgerEntryDTO;
import com.vaultcore.dto.TransferRequest;
import com.vaultcore.dto.TransferResponse;
import com.vaultcore.entity.*;
import com.vaultcore.exception.TransactionException;
import com.vaultcore.repository.AccountRepository;
import com.vaultcore.repository.FraudAlertRepository;
import com.vaultcore.repository.LedgerEntryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class TransferService {
    
    private final AccountRepository accountRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final FraudAlertRepository fraudAlertRepository;
    private final SecureRandom secureRandom = new SecureRandom();
    
    @Value("${app.fraud.threshold}")
    private BigDecimal fraudThreshold;
    
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public TransferResponse transfer(User user, TransferRequest request) {
        String transactionId = UUID.randomUUID().toString();
        
        Account fromAccount = accountRepository.findByAccountNumberWithLock(request.getFromAccountNumber())
                .orElseThrow(() -> new TransactionException("Source account not found"));
        
        Account toAccount = accountRepository.findByAccountNumberWithLock(request.getToAccountNumber())
                .orElseThrow(() -> new TransactionException("Destination account not found"));
        
        if (!fromAccount.getUser().getId().equals(user.getId())) {
            throw new TransactionException("You do not own the source account");
        }
        
        if (!fromAccount.isActive()) {
            throw new TransactionException("Source account is inactive");
        }
        
        if (!toAccount.isActive()) {
            throw new TransactionException("Destination account is inactive");
        }
        
        if (fromAccount.getAccountNumber().equals(toAccount.getAccountNumber())) {
            throw new TransactionException("Cannot transfer to the same account");
        }
        
        BigDecimal amount = request.getAmount();
        
        if (fromAccount.getBalance().compareTo(amount) < 0) {
            throw new TransactionException("Insufficient balance");
        }
        
        if (amount.compareTo(fraudThreshold) > 0) {
            return createFraudAlert(user, fromAccount, toAccount, transactionId, amount, request.getDescription());
        }
        
        return executeTransfer(fromAccount, toAccount, transactionId, amount, request.getDescription());
    }
    
    private TransferResponse executeTransfer(Account fromAccount, Account toAccount, 
                                              String transactionId, BigDecimal amount, String description) {
        BigDecimal fromNewBalance = fromAccount.getBalance().subtract(amount);
        BigDecimal toNewBalance = toAccount.getBalance().add(amount);
        
        fromAccount.setBalance(fromNewBalance);
        toAccount.setBalance(toNewBalance);
        
        accountRepository.save(fromAccount);
        accountRepository.save(toAccount);
        
        LedgerEntry debitEntry = LedgerEntry.builder()
                .transactionId(transactionId)
                .account(fromAccount)
                .entryType(LedgerEntry.EntryType.DEBIT)
                .amount(amount)
                .balanceAfter(fromNewBalance)
                .description(description != null ? description : "Transfer to " + toAccount.getAccountNumber())
                .referenceNumber(generateReferenceNumber())
                .build();
        
        LedgerEntry creditEntry = LedgerEntry.builder()
                .transactionId(transactionId)
                .account(toAccount)
                .entryType(LedgerEntry.EntryType.CREDIT)
                .amount(amount)
                .balanceAfter(toNewBalance)
                .description(description != null ? description : "Transfer from " + fromAccount.getAccountNumber())
                .referenceNumber(debitEntry.getReferenceNumber())
                .build();
        
        ledgerEntryRepository.save(debitEntry);
        ledgerEntryRepository.save(creditEntry);
        
        log.info("Transfer completed: {} from {} to {} amount {}", 
                transactionId, fromAccount.getAccountNumber(), toAccount.getAccountNumber(), amount);
        
        return TransferResponse.builder()
                .transactionId(transactionId)
                .status("COMPLETED")
                .fromAccountNumber(fromAccount.getAccountNumber())
                .toAccountNumber(toAccount.getAccountNumber())
                .amount(amount)
                .fromAccountBalance(fromNewBalance)
                .toAccountBalance(toNewBalance)
                .description(description)
                .timestamp(LocalDateTime.now())
                .requiresVerification(false)
                .build();
    }
    
    private TransferResponse createFraudAlert(User user, Account fromAccount, Account toAccount,
                                               String transactionId, BigDecimal amount, String description) {
        String verificationCode = generateVerificationCode();
        
        FraudAlert alert = FraudAlert.builder()
                .user(user)
                .account(fromAccount)
                .transactionId(transactionId)
                .amount(amount)
                .status(FraudAlert.AlertStatus.PENDING)
                .reason("Transaction amount exceeds threshold: " + fraudThreshold)
                .verificationCode(verificationCode)
                .verificationExpiresAt(LocalDateTime.now().plusMinutes(10))
                .build();
        
        fraudAlertRepository.save(alert);
        
        log.warn("FRAUD ALERT: High-value transaction detected. User: {}, Amount: {}, Code: {}", 
                user.getEmail(), amount, verificationCode);
        
        System.out.println("\n========================================");
        System.out.println("MOCK SMS/EMAIL - 2FA VERIFICATION");
        System.out.println("========================================");
        System.out.println("To: " + user.getEmail());
        System.out.println("Subject: VaultCore - Verify High-Value Transaction");
        System.out.println("----------------------------------------");
        System.out.println("Transaction ID: " + transactionId);
        System.out.println("Amount: $" + amount);
        System.out.println("From: " + fromAccount.getAccountNumber());
        System.out.println("To: " + toAccount.getAccountNumber());
        System.out.println("Verification Code: " + verificationCode);
        System.out.println("Expires in: 10 minutes");
        System.out.println("========================================\n");
        
        return TransferResponse.builder()
                .transactionId(transactionId)
                .status("PENDING_VERIFICATION")
                .fromAccountNumber(fromAccount.getAccountNumber())
                .toAccountNumber(toAccount.getAccountNumber())
                .amount(amount)
                .description(description)
                .timestamp(LocalDateTime.now())
                .requiresVerification(true)
                .verificationMessage("High-value transaction requires 2FA verification. Check your email/SMS for the code.")
                .build();
    }
    
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public TransferResponse verifyAndExecuteTransfer(User user, String transactionId, String verificationCode) {
        FraudAlert alert = fraudAlertRepository.findByTransactionIdAndStatus(transactionId, FraudAlert.AlertStatus.PENDING)
                .orElseThrow(() -> new TransactionException("No pending verification found for this transaction"));
        
        if (!alert.getUser().getId().equals(user.getId())) {
            throw new TransactionException("Access denied");
        }
        
        if (LocalDateTime.now().isAfter(alert.getVerificationExpiresAt())) {
            alert.setStatus(FraudAlert.AlertStatus.EXPIRED);
            fraudAlertRepository.save(alert);
            throw new TransactionException("Verification code expired");
        }
        
        if (!alert.getVerificationCode().equals(verificationCode)) {
            throw new TransactionException("Invalid verification code");
        }
        
        alert.setStatus(FraudAlert.AlertStatus.VERIFIED);
        alert.setVerifiedAt(LocalDateTime.now());
        fraudAlertRepository.save(alert);
        
        Account fromAccount = accountRepository.findByIdWithLock(alert.getAccount().getId())
                .orElseThrow(() -> new TransactionException("Source account not found"));
        
        Account toAccount = ledgerEntryRepository.findByTransactionId(transactionId).stream()
                .filter(e -> !e.getAccount().getId().equals(fromAccount.getId()))
                .findFirst()
                .map(LedgerEntry::getAccount)
                .orElseGet(() -> {
                    throw new TransactionException("Destination account not found");
                });
        
        toAccount = accountRepository.findByIdWithLock(toAccount.getId())
                .orElseThrow(() -> new TransactionException("Destination account not found"));
        
        return executeTransfer(fromAccount, toAccount, transactionId, alert.getAmount(), null);
    }
    
    @Transactional(readOnly = true)
    public Page<LedgerEntryDTO> getTransactionHistory(User user, String accountNumber, Pageable pageable) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new TransactionException("Account not found"));
        
        if (!account.getUser().getId().equals(user.getId())) {
            throw new TransactionException("Access denied to this account");
        }
        
        return ledgerEntryRepository.findByAccountOrderByCreatedAtDesc(account, pageable)
                .map(LedgerEntryDTO::fromEntity);
    }
    
    private String generateReferenceNumber() {
        return "REF" + System.currentTimeMillis() + secureRandom.nextInt(1000);
    }
    
    private String generateVerificationCode() {
        return String.format("%06d", secureRandom.nextInt(1000000));
    }
}
