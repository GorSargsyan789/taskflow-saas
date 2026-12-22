package com.taskflow.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity @Table(name="tasks")
public class TaskItem {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=180) private String title;
    @Column(length=2000) private String description;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private TaskStatus status=TaskStatus.TODO;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private TaskPriority priority=TaskPriority.MEDIUM;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="project_id") private Project project;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="assignee_id") private AppUser assignee;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="creator_id") private AppUser creator;
    private LocalDate dueDate;
    @Column(nullable=false) private Instant createdAt=Instant.now();
    @Column(nullable=false) private Instant updatedAt=Instant.now();
    protected TaskItem(){}
    public TaskItem(String title,String description,TaskPriority priority,LocalDate dueDate,Project project,AppUser creator,AppUser assignee){this.title=title;this.description=description;this.priority=priority==null?TaskPriority.MEDIUM:priority;this.dueDate=dueDate;this.project=project;this.creator=creator;this.assignee=assignee;}
    @PreUpdate public void touch(){updatedAt=Instant.now();}
    public Long getId(){return id;} public String getTitle(){return title;} public String getDescription(){return description;} public TaskStatus getStatus(){return status;} public TaskPriority getPriority(){return priority;} public Project getProject(){return project;} public AppUser getAssignee(){return assignee;} public AppUser getCreator(){return creator;} public LocalDate getDueDate(){return dueDate;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
    public void update(String title,String description,TaskPriority priority,LocalDate dueDate,AppUser assignee){this.title=title;this.description=description;this.priority=priority;this.dueDate=dueDate;this.assignee=assignee;}
    public void setStatus(TaskStatus status){this.status=status;}
}
