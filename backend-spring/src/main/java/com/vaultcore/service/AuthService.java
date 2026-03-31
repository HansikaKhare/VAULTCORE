package com.vaultcore.service;

import com.vaultcore.dto.*;
import com.vaultcore.entity.LoginAttempt;
import com.vaultcore.entity.User;
import com.vaultcore.exception.AuthException;
import com.vaultcore.repository.LoginAttemptRepository;
import com.vaultcore.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {
    
    private final UserRepository userRepository;
    private final LoginAttemptRepository loginAttemptRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    
    @Value("${app.fraud.lockout-attempts}")
    private int maxAttempts;
    
    @Value("${app.fraud.lockout-duration-minutes}")
    private int lockoutDurationMinutes;
    
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().toLowerCase().trim();
        
        if (userRepository.existsByEmail(email)) {
            throw new AuthException("Email already registered");
        }
        
        User user = User.builder()
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .role(User.Role.USER)
                .enabled(true)
                .build();
        
        user = userRepository.save(user);
        
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        
        log.info("User registered: {}", email);
        
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .user(UserDTO.fromEntity(user))
                .build();
    }
    
    @Transactional
    public AuthResponse login(LoginRequest request, String ipAddress) {
        String email = request.getEmail().toLowerCase().trim();
        String identifier = ipAddress + ":" + email;
        
        checkBruteForce(identifier);
        
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.getPassword())
            );
        } catch (BadCredentialsException e) {
            recordFailedAttempt(identifier);
            throw new AuthException("Invalid credentials");
        }
        
        clearFailedAttempts(identifier);
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AuthException("User not found"));
        
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        
        log.info("User logged in: {}", email);
        
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .user(UserDTO.fromEntity(user))
                .build();
    }
    
    @Transactional
    public AuthResponse refreshToken(String refreshToken) {
        var token = jwtService.verifyRefreshToken(refreshToken);
        User user = token.getUser();
        
        jwtService.revokeRefreshToken(refreshToken);
        
        String newAccessToken = jwtService.generateAccessToken(user);
        String newRefreshToken = jwtService.generateRefreshToken(user);
        
        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .user(UserDTO.fromEntity(user))
                .build();
    }
    
    @Transactional
    public void logout(String refreshToken) {
        jwtService.revokeRefreshToken(refreshToken);
    }
    
    private void checkBruteForce(String identifier) {
        loginAttemptRepository.findByIdentifier(identifier)
                .ifPresent(attempt -> {
                    if (attempt.isLocked()) {
                        throw new AuthException("Account locked. Try again later.");
                    }
                });
    }
    
    private void recordFailedAttempt(String identifier) {
        LoginAttempt attempt = loginAttemptRepository.findByIdentifier(identifier)
                .orElse(LoginAttempt.builder()
                        .identifier(identifier)
                        .attemptCount(0)
                        .build());
        
        attempt.setAttemptCount(attempt.getAttemptCount() + 1);
        attempt.setLastAttemptAt(LocalDateTime.now());
        
        if (attempt.getAttemptCount() >= maxAttempts) {
            attempt.setLockedUntil(LocalDateTime.now().plusMinutes(lockoutDurationMinutes));
            log.warn("Account locked due to too many failed attempts: {}", identifier);
        }
        
        loginAttemptRepository.save(attempt);
    }
    
    private void clearFailedAttempts(String identifier) {
        loginAttemptRepository.findByIdentifier(identifier)
                .ifPresent(loginAttemptRepository::delete);
    }
}
