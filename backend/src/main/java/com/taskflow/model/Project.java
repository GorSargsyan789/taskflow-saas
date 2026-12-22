package com.taskflow.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity @Table(name="projects")
public class Project {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false, length=120) private String name;
    @Column(length=1000) private String description;
    @Column(nullable=false, length=20) private String color = "violet";
    @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="owner_id") private AppUser owner;
    @Column(nullable=false) private Instant createdAt = Instant.now();
    @Column(nullable=false) private Instant updatedAt = Instant.now();
    protected Project() {}
    public Project(String name,String description,String color,AppUser owner){this.name=name;this.description=description;this.color=color==null?"violet":color;this.owner=owner;}
    @PreUpdate public void touch(){updatedAt=Instant.now();}
    public Long getId(){return id;} public String getName(){return name;} public String getDescription(){return description;}
    public String getColor(){return color;} public AppUser getOwner(){return owner;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
    public void update(String name,String description,String color){this.name=name;this.description=description;this.color=color==null?this.color:color;}
}
