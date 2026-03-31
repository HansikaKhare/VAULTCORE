package com.vaultcore.dto;

import com.vaultcore.entity.Account;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateAccountRequest {
    @NotNull(message = "Account type is required")
    private Account.AccountType accountType;
    
    private String currency = "USD";
}
