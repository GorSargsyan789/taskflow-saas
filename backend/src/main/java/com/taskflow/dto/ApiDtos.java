package com.taskflow.dto;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class ApiDtos {
    private ApiDtos(){}
    public record RegisterRequest(@NotBlank @Size(max=120) String name,@Email @NotBlank String email,@NotBlank @Size(min=8,max=72) String password){}
    public record LoginRequest(@Email @NotBlank String email,@NotBlank String password){}
    public record UserDto(Long id,String name,String email){}
    public record AuthResponse(String token,UserDto user){}
    public record ProjectRequest(@NotBlank @Size(max=120) String name,@Size(max=1000) String description,String color){}
    public record ProjectDto(Long id,String name,String description,String color,UserDto owner,int memberCount,int taskCount,Instant createdAt,Instant updatedAt){}
    public record MemberRequest(@Email @NotBlank String email,@Pattern(regexp="MEMBER|ADMIN") String role){}
    public record MemberDto(Long id,String name,String email,String role,Instant joinedAt,boolean owner){}
    public record TaskRequest(@NotBlank @Size(max=180) String title,@Size(max=2000) String description,String priority,LocalDate dueDate,Long assigneeId){}
    public record StatusRequest(@NotBlank String status){}
    public record TaskDto(Long id,String title,String description,String status,String priority,LocalDate dueDate,UserDto assignee,UserDto creator,Instant createdAt,Instant updatedAt){}
    public record CommentRequest(@NotBlank @Size(max=2000) String content){}
    public record CommentDto(Long id,String content,UserDto author,Instant createdAt){}
}
