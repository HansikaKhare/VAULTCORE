package com.vaultcore.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class VerifyFraudAlertRequest {
    @NotBlank(message = "Transaction ID is required")
    private String transactionId;
    
    @NotBlank(message = "Verification code is required")
    private String verificationCode;
}
