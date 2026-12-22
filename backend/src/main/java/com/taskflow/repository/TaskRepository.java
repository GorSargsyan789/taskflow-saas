package com.taskflow.repository;
import com.taskflow.model.TaskItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface TaskRepository extends JpaRepository<TaskItem,Long> { List<TaskItem> findByProjectIdOrderByCreatedAtDesc(Long projectId); }
