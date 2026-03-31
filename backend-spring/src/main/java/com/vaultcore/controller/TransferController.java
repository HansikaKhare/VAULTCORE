package com.vaultcore.controller;

import com.vaultcore.dto.LedgerEntryDTO;
import com.vaultcore.dto.TransferRequest;
import com.vaultcore.dto.TransferResponse;
import com.vaultcore.dto.VerifyFraudAlertRequest;
import com.vaultcore.entity.User;
import com.vaultcore.service.TransferService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/transfers")
@RequiredArgsConstructor
public class TransferController {
    
    private final TransferService transferService;
    
    @PostMapping
    public ResponseEntity<TransferResponse> transfer(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody TransferRequest request) {
        return ResponseEntity.ok(transferService.transfer(user, request));
    }
    
    @PostMapping("/verify")
    public ResponseEntity<TransferResponse> verifyTransfer(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody VerifyFraudAlertRequest request) {
        return ResponseEntity.ok(transferService.verifyAndExecuteTransfer(
                user, request.getTransactionId(), request.getVerificationCode()));
    }
    
    @GetMapping("/history/{accountNumber}")
    public ResponseEntity<Page<LedgerEntryDTO>> getTransactionHistory(
            @AuthenticationPrincipal User user,
            @PathVariable String accountNumber,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(transferService.getTransactionHistory(user, accountNumber, pageable));
    }
}
