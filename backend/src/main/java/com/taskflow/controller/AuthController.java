package com.taskflow.controller;

import com.taskflow.dto.ApiDtos.*;
import com.taskflow.model.AppUser;
import com.taskflow.repository.UserRepository;
import com.taskflow.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController @RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users; private final PasswordEncoder encoder; private final AuthenticationManager authManager; private final JwtService jwt;
    public AuthController(UserRepository users,PasswordEncoder encoder,AuthenticationManager authManager,JwtService jwt){this.users=users;this.encoder=encoder;this.authManager=authManager;this.jwt=jwt;}
    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request){
        String email=request.email().trim().toLowerCase();
        if(users.existsByEmail(email))throw new ResponseStatusException(HttpStatus.CONFLICT,"An account with this email already exists");
        AppUser user=users.save(new AppUser(request.name().trim(),email,encoder.encode(request.password())));
        UserDetails details=org.springframework.security.core.userdetails.User.withUsername(user.getEmail()).password(user.getPasswordHash()).roles("USER").build();
        return new AuthResponse(jwt.generateToken(details),toDto(user));
    }
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request){
        Authentication auth=authManager.authenticate(new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(),request.password()));
        AppUser user=users.findByEmail(auth.getName()).orElseThrow();
        return new AuthResponse(jwt.generateToken((UserDetails)auth.getPrincipal()),toDto(user));
    }
    @GetMapping("/me") public UserDto me(Authentication authentication){return toDto(users.findByEmail(authentication.getName()).orElseThrow());}
    private static UserDto toDto(AppUser u){return new UserDto(u.getId(),u.getName(),u.getEmail());}
}
