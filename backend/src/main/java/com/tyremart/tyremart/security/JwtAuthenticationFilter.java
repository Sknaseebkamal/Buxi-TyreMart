package com.tyremart.tyremart.security;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.tyremart.tyremart.entity.User;
import com.tyremart.tyremart.repository.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository) {

        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authorizationHeader =
                request.getHeader("Authorization");

        // Allow the request to continue if no Bearer token is supplied.
        // Spring Security will enforce authentication on protected endpoints.
        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {

            filterChain.doFilter(request, response);
            return;
        }

        String token = authorizationHeader.substring(7).trim();

        if (token.isEmpty()) {
            sendUnauthorized(response, "Missing authentication token.");
            return;
        }

        try {
            if (!jwtService.isTokenValid(token)) {
                SecurityContextHolder.clearContext();
                sendUnauthorized(
                        response,
                        "Invalid or expired authentication token."
                );
                return;
            }

            String email = jwtService.extractEmail(token);
            String tokenRole = jwtService.extractRole(token);

            if (email == null || email.isBlank()
                    || tokenRole == null || tokenRole.isBlank()) {

                SecurityContextHolder.clearContext();
                sendUnauthorized(
                        response,
                        "Required authentication information is missing."
                );
                return;
            }

            User user = userRepository.findByEmail(email)
                    .orElse(null);

            if (user == null || user.getRole() == null) {
                SecurityContextHolder.clearContext();
                sendUnauthorized(
                        response,
                        "Account not found. Please log in again."
                );
                return;
            }

            String databaseRole =
                    user.getRole().toUpperCase(Locale.ROOT);

            String jwtRole =
                    tokenRole.toUpperCase(Locale.ROOT);

            if (!databaseRole.equals(jwtRole)
                    || !databaseRole.equals("ADMIN")
                    && !databaseRole.equals("CUSTOMER")) {

                SecurityContextHolder.clearContext();
                sendUnauthorized(
                        response,
                        "Account role changed. Please log in again."
                );
                return;
            }

            SimpleGrantedAuthority authority =
                    new SimpleGrantedAuthority("ROLE_" + databaseRole);

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            user.getEmail(),
                            null,
                            List.of(authority)
                    );

            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

        } catch (Exception exception) {

            SecurityContextHolder.clearContext();

            // Log the exception on the server, not the JWT itself.
            logger.warn(
                    "JWT authentication failed for request: "
                            + request.getRequestURI(),
                    exception
            );

            sendUnauthorized(
                    response,
                    "Invalid or expired authentication token."
            );

            return;
        }

        filterChain.doFilter(request, response);
    }

    private void sendUnauthorized(
            HttpServletResponse response,
            String message) throws IOException {

        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        response.getWriter().write(
                "{\"message\":\"" + message + "\"}"
        );
    }
}

