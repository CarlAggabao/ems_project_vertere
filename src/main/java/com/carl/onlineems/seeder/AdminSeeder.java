package com.carl.onlineems.seeder;

import com.carl.onlineems.entity.User;
import com.carl.onlineems.enums.UserRole;
import com.carl.onlineems.enums.UserStatus;
import com.carl.onlineems.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminSeeder implements CommandLineRunner {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        seedAdmin();
    }

    private void seedAdmin(){
        if (userRepository.findByRole(UserRole.ROLE_ADMIN).isPresent()) {
            System.out.println(">> Admin user already exists, skipping seeder.");
            return;
        }

        User admin = User.builder()
                .username("admin")
                .password(passwordEncoder.encode("admin123"))
                .role(UserRole.ROLE_ADMIN)
                .status(UserStatus.ACTIVE)
                .build();

        userRepository.save(admin);
        System.out.println(">> Admin user created successfully!");
    }
}
