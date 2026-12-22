package com.taskflow.repository;
import com.taskflow.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
public interface ProjectRepository extends JpaRepository<Project,Long> {
 @Query("select p from Project p where p.owner.id=:uid or p.id in (select m.project.id from ProjectMember m where m.user.id=:uid) order by p.updatedAt desc") List<Project> findAccessible(@Param("uid") Long uid);
 @Query("select p from Project p where p.id=:pid and (p.owner.id=:uid or p.id in (select m.project.id from ProjectMember m where m.user.id=:uid))") Optional<Project> findAccessibleById(@Param("pid") Long pid,@Param("uid") Long uid);
}
