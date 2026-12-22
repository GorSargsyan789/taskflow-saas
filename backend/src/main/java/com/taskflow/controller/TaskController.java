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

@RestController @RequestMapping("/api/projects/{projectId}/tasks")
public class TaskController {
    private final ProjectRepository projects; private final ProjectMemberRepository members; private final TaskRepository tasks; private final TaskCommentRepository comments; private final UserRepository users;
    public TaskController(ProjectRepository projects,ProjectMemberRepository members,TaskRepository tasks,TaskCommentRepository comments,UserRepository users){this.projects=projects;this.members=members;this.tasks=tasks;this.comments=comments;this.users=users;}
    private AppUser current(Authentication a){return users.findByEmail(a.getName()).orElseThrow();}
    private Project accessibleProject(Long id,AppUser u){return projects.findAccessibleById(id,u.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Project not found"));}
    private TaskItem task(Long projectId,Long taskId){TaskItem t=tasks.findById(taskId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Task not found"));if(!t.getProject().getId().equals(projectId))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Task not found");return t;}
    private TaskDto dto(TaskItem t){return new TaskDto(t.getId(),t.getTitle(),t.getDescription(),t.getStatus().name(),t.getPriority().name(),t.getDueDate(),userDto(t.getAssignee()),userDto(t.getCreator()),t.getCreatedAt(),t.getUpdatedAt());}
    private UserDto userDto(AppUser u){return u==null?null:new UserDto(u.getId(),u.getName(),u.getEmail());}
    private TaskPriority priority(String value){try{return value==null?TaskPriority.MEDIUM:TaskPriority.valueOf(value.toUpperCase());}catch(IllegalArgumentException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Priority must be LOW, MEDIUM or HIGH");}}
    private AppUser assignee(Long id,Project p){if(id==null)return null;AppUser u=users.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Assignee not found"));if(!u.getId().equals(p.getOwner().getId())&&!members.existsByProjectIdAndUserId(p.getId(),u.getId()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Assignee must be a project member");return u;}
    @GetMapping @Transactional(readOnly=true) public List<TaskDto> list(@PathVariable Long projectId,Authentication a){accessibleProject(projectId,current(a));return tasks.findByProjectIdOrderByCreatedAtDesc(projectId).stream().map(this::dto).toList();}
    @PostMapping @Transactional public TaskDto create(@PathVariable Long projectId,@Valid @RequestBody TaskRequest r,Authentication a){AppUser u=current(a);Project p=accessibleProject(projectId,u);TaskItem item=new TaskItem(r.title().trim(),r.description(),priority(r.priority()),r.dueDate(),p,u,assignee(r.assigneeId(),p));return dto(tasks.save(item));}
    @PutMapping("/{taskId}") @Transactional public TaskDto update(@PathVariable Long projectId,@PathVariable Long taskId,@Valid @RequestBody TaskRequest r,Authentication a){AppUser u=current(a);accessibleProject(projectId,u);TaskItem t=task(projectId,taskId);t.update(r.title().trim(),r.description(),priority(r.priority()),r.dueDate(),assignee(r.assigneeId(),t.getProject()));return dto(t);}
    @PatchMapping("/{taskId}/status") @Transactional public TaskDto status(@PathVariable Long projectId,@PathVariable Long taskId,@Valid @RequestBody StatusRequest r,Authentication a){accessibleProject(projectId,current(a));TaskItem t=task(projectId,taskId);try{t.setStatus(TaskStatus.valueOf(r.status().toUpperCase()));}catch(IllegalArgumentException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Status must be TODO, IN_PROGRESS or DONE");}return dto(t);}
    @DeleteMapping("/{taskId}") @ResponseStatus(HttpStatus.NO_CONTENT) @Transactional public void delete(@PathVariable Long projectId,@PathVariable Long taskId,Authentication a){accessibleProject(projectId,current(a));TaskItem t=task(projectId,taskId);comments.deleteAll(comments.findByTaskIdOrderByCreatedAtAsc(taskId));tasks.delete(t);}
    @GetMapping("/{taskId}/comments") @Transactional(readOnly=true) public List<CommentDto> getComments(@PathVariable Long projectId,@PathVariable Long taskId,Authentication a){accessibleProject(projectId,current(a));TaskItem t=task(projectId,taskId);return comments.findByTaskIdOrderByCreatedAtAsc(t.getId()).stream().map(c->new CommentDto(c.getId(),c.getContent(),userDto(c.getAuthor()),c.getCreatedAt())).toList();}
    @PostMapping("/{taskId}/comments") @Transactional public CommentDto addComment(@PathVariable Long projectId,@PathVariable Long taskId,@Valid @RequestBody CommentRequest r,Authentication a){AppUser u=current(a);accessibleProject(projectId,u);TaskItem t=task(projectId,taskId);TaskComment c=comments.save(new TaskComment(t,u,r.content().trim()));return new CommentDto(c.getId(),c.getContent(),userDto(c.getAuthor()),c.getCreatedAt());}
}
