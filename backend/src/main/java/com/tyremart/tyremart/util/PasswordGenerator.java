package com.tyremart.tyremart.util;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class PasswordGenerator {

    public static void main(String[] args) {

        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

        String password = "Admin123456";

        String hash = encoder.encode(password);

        System.out.println("BCrypt Hash:");
        System.out.println(hash);

        boolean result = encoder.matches(password, hash);

        System.out.println("Password Match:");
        System.out.println(result);
    }
}