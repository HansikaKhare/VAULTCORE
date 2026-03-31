package com.vaultcore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "login_attempts")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginAttempt {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private String identifier;
    
    @Column(nullable = false)
    private int attemptCount;
    
    private LocalDateTime lockedUntil;
    
    @Column(nullable = false)
    private LocalDateTime lastAttemptAt;
    
    @PrePersist
    protected void onCreate() {
        lastAttemptAt = LocalDateTime.now();
    }
    
    public boolean isLocked() {
        return lockedUntil != null && LocalDateTime.now().isBefore(lockedUntil);
    }
}
