package com.vaultcore.service;

import com.vaultcore.dto.AccountDTO;
import com.vaultcore.dto.CreateAccountRequest;
import com.vaultcore.entity.Account;
import com.vaultcore.entity.User;
import com.vaultcore.exception.AccountException;
import com.vaultcore.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AccountService {
    
    private final AccountRepository accountRepository;
    private final SecureRandom secureRandom = new SecureRandom();
    
    @Transactional
    public AccountDTO createAccount(User user, CreateAccountRequest request) {
        String accountNumber = generateAccountNumber();
        
        Account account = Account.builder()
                .accountNumber(accountNumber)
                .user(user)
                .accountType(request.getAccountType())
                .balance(BigDecimal.ZERO)
                .currency(request.getCurrency() != null ? request.getCurrency() : "USD")
                .active(true)
                .build();
        
        account = accountRepository.save(account);
        log.info("Account created: {} for user: {}", accountNumber, user.getEmail());
        
        return AccountDTO.fromEntity(account);
    }
    
    @Transactional(readOnly = true)
    public List<AccountDTO> getUserAccounts(User user) {
        return accountRepository.findByUserAndActiveTrue(user).stream()
                .map(AccountDTO::fromEntity)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public AccountDTO getAccountByNumber(String accountNumber, User user) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new AccountException("Account not found"));
        
        if (!account.getUser().getId().equals(user.getId())) {
            throw new AccountException("Access denied to this account");
        }
        
        return AccountDTO.fromEntity(account);
    }
    
    @Transactional(readOnly = true)
    public BigDecimal getBalance(String accountNumber, User user) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new AccountException("Account not found"));
        
        if (!account.getUser().getId().equals(user.getId())) {
            throw new AccountException("Access denied to this account");
        }
        
        return account.getBalance();
    }
    
    private String generateAccountNumber() {
        String accountNumber;
        do {
            StringBuilder sb = new StringBuilder();
            sb.append("VC");
            for (int i = 0; i < 14; i++) {
                sb.append(secureRandom.nextInt(10));
            }
            accountNumber = sb.toString();
        } while (accountRepository.existsByAccountNumber(accountNumber));
        
        return accountNumber;
    }
    
    @Transactional
    public AccountDTO deposit(String accountNumber, BigDecimal amount, User user) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AccountException("Deposit amount must be greater than 0");
        }
        
        Account account = accountRepository.findByAccountNumberWithLock(accountNumber)
                .orElseThrow(() -> new AccountException("Account not found"));
        
        if (!account.getUser().getId().equals(user.getId())) {
            throw new AccountException("Access denied to this account");
        }
        
        account.setBalance(account.getBalance().add(amount));
        account = accountRepository.save(account);
        
        log.info("Deposit of {} to account {} completed", amount, accountNumber);
        
        return AccountDTO.fromEntity(account);
    }
}
