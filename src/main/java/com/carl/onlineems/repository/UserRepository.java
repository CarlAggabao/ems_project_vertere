package com.carl.onlineems.repository;

import com.carl.onlineems.entity.User;
import com.carl.onlineems.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    Optional<User> findByRole(UserRole role);
}
