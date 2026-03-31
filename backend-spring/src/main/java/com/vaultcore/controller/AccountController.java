package com.vaultcore.controller;

import com.vaultcore.dto.AccountDTO;
import com.vaultcore.dto.CreateAccountRequest;
import com.vaultcore.entity.User;
import com.vaultcore.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/accounts")
@RequiredArgsConstructor
public class AccountController {
    
    private final AccountService accountService;
    
    @PostMapping
    public ResponseEntity<AccountDTO> createAccount(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody CreateAccountRequest request) {
        return ResponseEntity.ok(accountService.createAccount(user, request));
    }
    
    @GetMapping
    public ResponseEntity<List<AccountDTO>> getUserAccounts(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(accountService.getUserAccounts(user));
    }
    
    @GetMapping("/{accountNumber}")
    public ResponseEntity<AccountDTO> getAccount(
            @AuthenticationPrincipal User user,
            @PathVariable String accountNumber) {
        return ResponseEntity.ok(accountService.getAccountByNumber(accountNumber, user));
    }
    
    @GetMapping("/{accountNumber}/balance")
    public ResponseEntity<Map<String, Object>> getBalance(
            @AuthenticationPrincipal User user,
            @PathVariable String accountNumber) {
        BigDecimal balance = accountService.getBalance(accountNumber, user);
        return ResponseEntity.ok(Map.of(
                "accountNumber", accountNumber,
                "balance", balance
        ));
    }
    
    @PostMapping("/{accountNumber}/deposit")
    public ResponseEntity<AccountDTO> deposit(
            @AuthenticationPrincipal User user,
            @PathVariable String accountNumber,
            @RequestBody Map<String, BigDecimal> request) {
        BigDecimal amount = request.get("amount");
        return ResponseEntity.ok(accountService.deposit(accountNumber, amount, user));
    }
}
