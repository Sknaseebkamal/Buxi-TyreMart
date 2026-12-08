package com.tyremart.tyremart.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.tyremart.tyremart.security.JwtAuthenticationFilter;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        // =========================
        // UNAUTHORIZED HANDLER - 401
        // =========================

        AuthenticationEntryPoint authenticationEntryPoint =
                (request, response, authException) -> {
                    response.setStatus(HttpStatus.UNAUTHORIZED.value());
                };

        // =========================
        // FORBIDDEN HANDLER - 403
        // =========================

        AccessDeniedHandler accessDeniedHandler =
                (request, response, accessDeniedException) -> {
                    response.setStatus(HttpStatus.FORBIDDEN.value());
                };

        http

            // =========================
            // CSRF
            // =========================

            .csrf(csrf -> csrf.disable())

            // =========================
            // CORS
            // =========================

            .cors(cors -> {})

            // =========================
            // SESSION
            // =========================

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            // =========================
            // EXCEPTION HANDLING
            // =========================

            .exceptionHandling(exception -> exception
                .authenticationEntryPoint(authenticationEntryPoint)
                .accessDeniedHandler(accessDeniedHandler)
            )

            // =========================
            // AUTHORIZATION RULES
            // =========================

            .authorizeHttpRequests(auth -> auth
            		// Public access to uploaded images
            		.requestMatchers("/uploads/**").permitAll()

                // =========================
                // AUTHENTICATION
                // =========================

                // Login, Register and User API
            		.requestMatchers("/api/auth/login",
            				"/api/auth/register"
            				).permitAll()
            		
            		// Customer can submit password reset request without login
            		.requestMatchers(
            		    HttpMethod.POST,
            		    "/api/password-reset-requests"
            		).permitAll()
            		
            		.requestMatchers(
            				"/api/users/**"
            				).hasRole("ADMIN")


                // =========================
            	
            		// =========================
            		// PRODUCTS
            		// =========================

            		// Product image upload: ADMIN only
            		.requestMatchers(
            		    HttpMethod.POST,
            		    "/api/products/upload-image"
            		).hasRole("ADMIN")

            		// Anyone can view products
            		.requestMatchers(
            		    HttpMethod.GET,
            		    "/api/products",
            		    "/api/products/**"
            		).permitAll()

            		// Only ADMIN can add products
            		.requestMatchers(
            		    HttpMethod.POST,
            		    "/api/products",
            		    "/api/products/**"
            		).hasRole("ADMIN")

            		// Only ADMIN can update products
            		.requestMatchers(
            		    HttpMethod.PUT,
            		    "/api/products",
            		    "/api/products/**"
            		).hasRole("ADMIN")

            		// Only ADMIN can delete products
            		.requestMatchers(
            		    HttpMethod.DELETE,
            		    "/api/products",
            		    "/api/products/**"
            		).hasRole("ADMIN")
            		

                // =========================
                // ORDERS
                // =========================

                // Customers and ADMIN can view orders
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/orders",
                    "/api/orders/**"
                ).authenticated()

                // Customers and ADMIN can create orders
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/orders",
                    "/api/orders/**"
                ).authenticated()

                // Only ADMIN can delete orders
                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/orders",
                    "/api/orders/**"
                ).hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT,
                		"/api/orders", 
                		"/api/orders/**"
                		).hasRole("ADMIN")


                // =========================
                // ORDER ITEMS
                // =========================

                // Logged-in customers and ADMIN
                // can access order items
                .requestMatchers(
                    "/api/order-items",
                    "/api/order-items/**"
                ).authenticated()


                // =========================
                // ADMIN
                // =========================

                // Only ADMIN can access admin APIs
                .requestMatchers(
                    "/api/admin/**"
                ).hasRole("ADMIN")


                // =========================
                // EVERYTHING ELSE
                // =========================

                // All remaining APIs require login
                .anyRequest().authenticated()
            )

            // =========================
            // JWT FILTER
            // =========================

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}