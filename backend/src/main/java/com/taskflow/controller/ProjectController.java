package com.taskflow.controller;

import com.taskflow.dto.ApiDtos.*;
import com.taskflow.model.*;
import com.taskflow.repository.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController @RequestMapping("/api/projects")
public class ProjectController {
    private final ProjectRepository projects; private final ProjectMemberRepository members; private final TaskRepository tasks; private final TaskCommentRepository comments; private final UserRepository users;
    public ProjectController(ProjectRepository projects,ProjectMemberRepository members,TaskRepository tasks,TaskCommentRepository comments,UserRepository users){this.projects=projects;this.members=members;this.tasks=tasks;this.comments=comments;this.users=users;}
    private AppUser current(Authentication a){return users.findByEmail(a.getName()).orElseThrow();}
    private Project accessible(Long id,AppUser u){return projects.findAccessibleById(id,u.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Project not found"));}
    private ProjectDto dto(Project p){return new ProjectDto(p.getId(),p.getName(),p.getDescription(),p.getColor(),new UserDto(p.getOwner().getId(),p.getOwner().getName(),p.getOwner().getEmail()),members.findByProjectId(p.getId()).size()+1,tasks.findByProjectIdOrderByCreatedAtDesc(p.getId()).size(),p.getCreatedAt(),p.getUpdatedAt());}
    @GetMapping @Transactional(readOnly=true) public List<ProjectDto> list(Authentication a){return projects.findAccessible(current(a).getId()).stream().map(this::dto).toList();}
    @PostMapping @Transactional public ProjectDto create(@Valid @RequestBody ProjectRequest r,Authentication a){AppUser u=current(a);return dto(projects.save(new Project(r.name().trim(),r.description(),r.color(),u)));}
    @GetMapping("/{id}") @Transactional(readOnly=true) public ProjectDto get(@PathVariable Long id,Authentication a){return dto(accessible(id,current(a)));}
    @PutMapping("/{id}") @Transactional public ProjectDto update(@PathVariable Long id,@Valid @RequestBody ProjectRequest r,Authentication a){AppUser u=current(a);Project p=accessible(id,u);if(!p.getOwner().getId().equals(u.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the project owner can edit project settings");p.update(r.name().trim(),r.description(),r.color());return dto(p);}
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) @Transactional public void delete(@PathVariable Long id,Authentication a){AppUser u=current(a);Project p=accessible(id,u);if(!p.getOwner().getId().equals(u.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the project owner can delete this project");
        List<TaskItem> projectTasks=tasks.findByProjectIdOrderByCreatedAtDesc(id);for(TaskItem t:projectTasks)comments.deleteAll(comments.findByTaskIdOrderByCreatedAtAsc(t.getId()));tasks.deleteAll(projectTasks);members.deleteAll(members.findByProjectId(id));projects.delete(p);}
    @GetMapping("/{id}/members") @Transactional(readOnly=true) public List<MemberDto> getMembers(@PathVariable Long id,Authentication a){Project p=accessible(id,current(a));List<MemberDto> result=new java.util.ArrayList<>();AppUser owner=p.getOwner();result.add(new MemberDto(owner.getId(),owner.getName(),owner.getEmail(),"OWNER",owner.getCreatedAt(),true));for(ProjectMember m:members.findByProjectId(id)){AppUser u=m.getUser();result.add(new MemberDto(u.getId(),u.getName(),u.getEmail(),m.getRole(),m.getJoinedAt(),false));}return result;}
    @PostMapping("/{id}/members") @Transactional public MemberDto addMember(@PathVariable Long id,@Valid @RequestBody MemberRequest r,Authentication a){AppUser actor=current(a);Project p=accessible(id,actor);if(!p.getOwner().getId().equals(actor.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the owner can add team members");AppUser target=users.findByEmail(r.email().trim().toLowerCase()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"No TaskFlow user found with this email"));if(target.getId().equals(p.getOwner().getId())||members.existsByProjectIdAndUserId(id,target.getId()))throw new ResponseStatusException(HttpStatus.CONFLICT,"This user is already part of the project");ProjectMember m=members.save(new ProjectMember(p,target,r.role()==null?"MEMBER":r.role()));return new MemberDto(target.getId(),target.getName(),target.getEmail(),m.getRole(),m.getJoinedAt(),false);}
    @DeleteMapping("/{id}/members/{userId}") @ResponseStatus(HttpStatus.NO_CONTENT) @Transactional public void removeMember(@PathVariable Long id,@PathVariable Long userId,Authentication a){AppUser actor=current(a);Project p=accessible(id,actor);if(!p.getOwner().getId().equals(actor.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the owner can remove team members");ProjectMember member=members.findByProjectIdAndUserId(id,userId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Member not found"));members.delete(member);}
}
