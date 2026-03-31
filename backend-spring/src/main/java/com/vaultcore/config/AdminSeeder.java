package com.vaultcore.config;

import com.vaultcore.entity.User;
import com.vaultcore.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.file.Files;
import java.nio.file.Path;

@Component
@RequiredArgsConstructor
@Slf4j
public class AdminSeeder implements CommandLineRunner {
    
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    
    @Value("${app.admin.email}")
    private String adminEmail;
    
    @Value("${app.admin.password}")
    private String adminPassword;
    
    @Override
    public void run(String... args) throws Exception {
        String email = adminEmail.toLowerCase().trim();
        
        if (!userRepository.existsByEmail(email)) {
            User admin = User.builder()
                    .email(email)
                    .password(passwordEncoder.encode(adminPassword))
                    .firstName("Admin")
                    .lastName("User")
                    .role(User.Role.ADMIN)
                    .enabled(true)
                    .build();
            
            userRepository.save(admin);
            log.info("Admin user created: {}", email);
        } else {
            log.info("Admin user already exists: {}", email);
        }
        
        writeTestCredentials();
    }
    
    private void writeTestCredentials() {
        try {
            Path memoryDir = Path.of("/app/memory");
            if (!Files.exists(memoryDir)) {
                Files.createDirectories(memoryDir);
            }
            
            try (PrintWriter writer = new PrintWriter(new FileWriter("/app/memory/test_credentials.md"))) {
                writer.println("# VaultCore Financial - Test Credentials");
                writer.println();
                writer.println("## Admin User");
                writer.println("- Email: " + adminEmail);
                writer.println("- Password: " + adminPassword);
                writer.println("- Role: ADMIN");
                writer.println();
                writer.println("## Auth Endpoints");
                writer.println("- POST /api/auth/register - Register new user");
                writer.println("- POST /api/auth/login - Login");
                writer.println("- POST /api/auth/refresh - Refresh token");
                writer.println("- POST /api/auth/logout - Logout");
                writer.println("- GET /api/auth/me - Get current user");
                writer.println();
                writer.println("## Account Endpoints");
                writer.println("- POST /api/accounts - Create account");
                writer.println("- GET /api/accounts - Get user accounts");
                writer.println("- GET /api/accounts/{accountNumber} - Get account details");
                writer.println("- GET /api/accounts/{accountNumber}/balance - Get balance");
                writer.println();
                writer.println("## Transfer Endpoints");
                writer.println("- POST /api/transfers - Transfer money");
                writer.println("- POST /api/transfers/verify - Verify high-value transfer");
                writer.println("- GET /api/transfers/history/{accountNumber} - Transaction history");
            }
            
            log.info("Test credentials written to /app/memory/test_credentials.md");
        } catch (Exception e) {
            log.error("Failed to write test credentials: {}", e.getMessage());
        }
    }
}
