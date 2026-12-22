package com.taskflow.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity @Table(name="task_comments")
public class TaskComment {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="task_id") private TaskItem task;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="author_id") private AppUser author;
    @Column(nullable=false,length=2000) private String content;
    @Column(nullable=false) private Instant createdAt=Instant.now();
    protected TaskComment(){}
    public TaskComment(TaskItem task,AppUser author,String content){this.task=task;this.author=author;this.content=content;}
    public Long getId(){return id;} public TaskItem getTask(){return task;} public AppUser getAuthor(){return author;} public String getContent(){return content;} public Instant getCreatedAt(){return createdAt;}
}
