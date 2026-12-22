import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check,
  CheckCheck, ChevronDown, CircleHelp, Clock3, Command, FolderKanban, LayoutDashboard,
  LogOut, MessageCircle, MoreHorizontal, Plus, Search, Settings2, ShieldCheck,
  Sparkles, Users, X, Zap,
} from 'lucide-react'
import { authApi, projectApi, taskApi, type Comment, type Member, type Project, type Task, type User } from './api'

const PROJECT_COLORS = ['violet', 'blue', 'mint', 'orange', 'pink']
const STATUSES: { key: Task['status']; label: string; tint: string }[] = [
  { key: 'TODO', label: 'To do', tint: 'slate' },
  { key: 'IN_PROGRESS', label: 'In progress', tint: 'violet' },
  { key: 'DONE', label: 'Completed', tint: 'mint' },
]

function initials(name = '') { return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U' }
function prettyDate(value?: string | null) { if (!value) return 'No due date'; return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) }
function isOverdue(value?: string | null) { return Boolean(value && new Date(`${value}T23:59:59`) < new Date()) }
function errorText(error: unknown) { return error instanceof Error ? error.message : 'Something went wrong. Please try again.' }

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('taskflow_token'))
  const [user, setUser] = useState<User | null>(null)
  const [booting, setBooting] = useState(Boolean(token))
  const [projects, setProjects] = useState<Project[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [query, setQuery] = useState('')
  const [loadingWorkspace, setLoadingWorkspace] = useState(false)
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState<'project' | 'task' | 'invite' | null>(null)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)

  const activeProject = projects.find((project) => project.id === activeId) || null

  const signOut = useCallback(() => {
    localStorage.removeItem('taskflow_token')
    setToken(null); setUser(null); setProjects([]); setTasks([]); setMembers([]); setActiveId(null)
  }, [])

  const loadProjects = useCallback(async (accessToken: string, preferredId?: number | null) => {
    const data = await projectApi.list(accessToken)
    setProjects(data)
    setActiveId((current) => {
      const next = preferredId ?? current
      return data.some((item) => item.id === next) ? next : (data[0]?.id ?? null)
    })
  }, [])

  const loadWorkspace = useCallback(async (accessToken: string, projectId: number) => {
    setLoadingWorkspace(true)
    try {
      const [taskData, memberData] = await Promise.all([
        taskApi.list(accessToken, projectId), projectApi.members(accessToken, projectId),
      ])
      setTasks(taskData); setMembers(memberData)
    } catch (error) { setNotice(errorText(error)) }
    finally { setLoadingWorkspace(false) }
  }, [])

  useEffect(() => {
    if (!token) { setBooting(false); return }
    let cancelled = false
    Promise.all([authApi.me(token), projectApi.list(token)]).then(([profile, data]) => {
      if (cancelled) return
      setUser(profile); setProjects(data); setActiveId((current) => data.some((p) => p.id === current) ? current : (data[0]?.id ?? null))
    }).catch(() => { if (!cancelled) signOut() }).finally(() => { if (!cancelled) setBooting(false) })
    return () => { cancelled = true }
  }, [token, signOut])

  useEffect(() => {
    if (token && activeId) loadWorkspace(token, activeId)
    else { setTasks([]); setMembers([]) }
  }, [token, activeId, loadWorkspace])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3400)
    return () => window.clearTimeout(timer)
  }, [notice])

  const refresh = async (projectId = activeId) => {
    if (!token) return
    await loadProjects(token, projectId)
    if (projectId) await loadWorkspace(token, projectId)
  }

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const value = `${task.title} ${task.description || ''} ${task.assignee?.name || ''}`.toLowerCase()
    return value.includes(query.toLowerCase())
  }), [tasks, query])

  const handleAuth = (nextToken: string, profile: User) => {
    localStorage.setItem('taskflow_token', nextToken); setToken(nextToken); setUser(profile); setBooting(true)
  }

  const createProject = async (data: { name: string; description: string; color: string }) => {
    if (!token) return
    try { const project = await projectApi.create(token, data); await loadProjects(token, project.id); setModal(null); setNotice('Your new workspace is ready.') }
    catch (error) { setNotice(errorText(error)) }
  }

  const createTask = async (data: TaskFormData) => {
    if (!token || !activeId) return
    try { await taskApi.create(token, activeId, data); await loadWorkspace(token, activeId); await loadProjects(token, activeId); setModal(null); setNotice('Task added to your board.') }
    catch (error) { setNotice(errorText(error)) }
  }

  const updateTask = async (task: Task, data: TaskFormData) => {
    if (!token || !activeId) return
    try { await taskApi.update(token, activeId, task.id, data); await loadWorkspace(token, activeId); await loadProjects(token, activeId); setSelectedTask(null); setNotice('Task updated.') }
    catch (error) { setNotice(errorText(error)) }
  }

  const changeStatus = async (task: Task, status: Task['status']) => {
    if (!token || !activeId || task.status === status) return
    try { await taskApi.status(token, activeId, task.id, status); setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status } : item)); await loadProjects(token, activeId) }
    catch (error) { setNotice(errorText(error)) }
  }

  const deleteTask = async (task: Task) => {
    if (!token || !activeId) return
    try { await taskApi.remove(token, activeId, task.id); setSelectedTask(null); await loadWorkspace(token, activeId); await loadProjects(token, activeId); setNotice('Task deleted.') }
    catch (error) { setNotice(errorText(error)) }
  }

  const addMember = async (email: string) => {
    if (!token || !activeId) return
    try { await projectApi.addMember(token, activeId, email, 'MEMBER'); setMembers(await projectApi.members(token, activeId)); setModal(null); setNotice('Team member added.') }
    catch (error) { setNotice(errorText(error)) }
  }

  if (booting) return <div className="boot-screen"><div className="brand-mark large">t.</div><span className="spinner" /> <p>Getting your workspace ready…</p></div>
  if (!token || !user) return <AuthScreen onAuth={handleAuth} />

  const completed = tasks.filter((task) => task.status === 'DONE').length
  const inProgress = tasks.filter((task) => task.status === 'IN_PROGRESS').length
  const overdue = tasks.filter((task) => task.status !== 'DONE' && isOverdue(task.dueDate)).length
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><div className="brand-mark">t.</div><span>taskflow<span className="brand-period">.</span></span><span className="workspace-pill">WORKSPACE</span></div>
        <div className="side-section-label">WORKSPACE</div>
        <button className="side-link active"><LayoutDashboard size={17} /> Overview <span className="side-shortcut">⌘ 1</span></button>
        <div className="side-section-head"><span className="side-section-label">YOUR PROJECTS</span><button className="icon-button subtle" onClick={() => setModal('project')} aria-label="Add project"><Plus size={16} /></button></div>
        <div className="project-nav">
          {projects.map((project) => <button key={project.id} onClick={() => setActiveId(project.id)} className={`project-nav-item ${activeId === project.id ? 'selected' : ''}`}><span className={`project-dot ${project.color || 'violet'}`} /><span className="project-nav-name">{project.name}</span><span className="project-nav-count">{project.taskCount}</span></button>)}
          {projects.length === 0 && <p className="side-empty">Your projects will appear here.</p>}
        </div>
        <button className="side-create" onClick={() => setModal('project')}><Plus size={16} /> Create a project</button>
        <div className="sidebar-spacer" />
        <div className="sidebar-note"><div className="note-icon"><Sparkles size={15} /></div><strong>Make progress visible.</strong><p>Small steps add up to meaningful work.</p></div>
        <div className="sidebar-profile"><div className="avatar avatar-lilac">{initials(user.name)}</div><div className="profile-copy"><strong>{user.name}</strong><span>{user.email}</span></div><button className="icon-button subtle" onClick={signOut} title="Sign out"><LogOut size={16} /></button></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{activeProject?.name || 'Overview'}</strong></div>
          <div className="topbar-actions"><label className="search-box"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks..." /><kbd>/</kbd></label><button className="icon-button notification-button" title="Notifications"><Bell size={17} /><i /></button><div className="topbar-avatar">{initials(user.name)}</div></div>
        </header>

        <div className="content-wrap">
          {!activeProject ? (
            <div className="empty-workspace"><div className="empty-art"><div className="empty-art-card one"><FolderKanban size={22} /></div><div className="empty-art-card two"><CheckCheck size={23} /></div><div className="empty-art-card three"><Sparkles size={22} /></div></div><span className="eyebrow">A CLEAR SPACE TO THINK</span><h1>Make room for<br /><em>great work.</em></h1><p>Create your first project and bring your team's next big idea to life.</p><button className="primary-button" onClick={() => setModal('project')}><Plus size={17} /> Create your first project</button></div>
          ) : (
            <>
              <section className="page-intro">
                <div><div className="eyebrow">YOUR WORKSPACE <span className="eyebrow-line" /></div><div className="title-row"><span className={`project-title-dot ${activeProject.color || 'violet'}`} /><h1>{activeProject.name}</h1><button className="icon-button title-more" title="Project options" onClick={() => setNotice('Project settings can be managed by the project owner.')}><MoreHorizontal size={20} /></button></div><p className="page-subtitle">{activeProject.description || 'A shared space to plan, focus, and move work forward.'}</p></div>
                <div className="intro-actions"><div className="avatar-stack">{members.slice(0, 4).map((member, index) => <div key={member.id} className={`avatar-stack-item stack-${index % 4}`} title={member.name}>{initials(member.name)}</div>)}{members.length > 4 && <div className="avatar-stack-more">+{members.length - 4}</div>}</div><button className="outline-button" onClick={() => setModal('invite')}><Users size={16} /> Invite</button><button className="primary-button" onClick={() => setModal('task')}><Plus size={17} /> New task</button></div>
              </section>

              <section className="stats-grid">
                <StatCard icon={<FolderKanban size={17} />} label="Total tasks" value={tasks.length} note="Across this project" tone="lavender" />
                <StatCard icon={<Activity size={17} />} label="In progress" value={inProgress} note="Currently moving" tone="blue" trend={<ArrowUpRight size={15} />} />
                <StatCard icon={<CheckCheck size={17} />} label="Completed" value={completed} note={`${progress}% completion rate`} tone="green" trend={<ArrowUpRight size={15} />} />
                <StatCard icon={<Clock3 size={17} />} label="Overdue" value={overdue} note={overdue ? 'Needs your attention' : 'You are all caught up'} tone={overdue ? 'orange' : 'green'} trend={overdue ? <ArrowDownRight size={15} /> : undefined} />
              </section>

              <section className="board-section">
                <div className="board-heading"><div><div className="section-overline">THE BIG PICTURE</div><h2>Project board <span className="task-total">{visibleTasks.length}</span></h2></div><div className="board-tools"><span className="board-updated"><span className="live-dot" /> Live workspace</span><button className="icon-button filter-button" title="Filter options" onClick={() => setQuery('')}><Settings2 size={17} /></button></div></div>
                <div className="board-grid">
                  {STATUSES.map((status) => {
                    const columnTasks = visibleTasks.filter((task) => task.status === status.key)
                    return <div className={`board-column column-${status.tint}`} key={status.key} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { const id = Number(event.dataTransfer.getData('taskId')); const moving = tasks.find((task) => task.id === id); if (moving) changeStatus(moving, status.key) }}>
                      <div className="column-heading"><div className="column-title"><span className={`status-dot ${status.tint}`} />{status.label}<span className="column-count">{columnTasks.length}</span></div><button className="icon-button subtle" onClick={() => setModal('task')} title={`Add ${status.label.toLowerCase()} task`}><Plus size={16} /></button></div>
                      <div className="task-list">
                        {columnTasks.map((task) => <TaskCard key={task.id} task={task} onOpen={() => setSelectedTask(task)} />)}
                        {columnTasks.length === 0 && <div className="column-empty"><span>{status.key === 'TODO' ? '✳' : status.key === 'IN_PROGRESS' ? '◌' : '✓'}</span><p>{query ? 'No matching tasks' : 'Nothing here yet'}</p></div>}
                      </div>
                      <button className="add-task-inline" onClick={() => setModal('task')}><Plus size={15} /> Add a task</button>
                    </div>
                  })}
                </div>
                {loadingWorkspace && <div className="loading-line"><span className="spinner small" /> Syncing your board…</div>}
              </section>

              <footer className="dashboard-footer"><span>Made for focused teams.</span><span><ShieldCheck size={13} /> Your workspace is private</span><span>TaskFlow <b>•</b> 1.0</span></footer>
            </>
          )}
        </div>
      </main>

      {modal === 'project' && <ProjectModal onClose={() => setModal(null)} onSave={createProject} />}
      {modal === 'task' && <TaskModal members={members} onClose={() => setModal(null)} onSave={createTask} />}
      {modal === 'invite' && <InviteModal onClose={() => setModal(null)} onInvite={addMember} />}
      {selectedTask && activeId && token && <TaskDetailModal task={selectedTask} members={members} token={token} projectId={activeId} onClose={() => setSelectedTask(null)} onSave={(data) => updateTask(selectedTask, data)} onDelete={() => deleteTask(selectedTask)} onCommentAdded={(comment) => setNotice('Comment added.')} />}
      {notice && <div className="toast"><span className="toast-check"><Check size={14} /></span>{notice}<button onClick={() => setNotice('')}><X size={14} /></button></div>}
    </div>
  )
}

function StatCard({ icon, label, value, note, tone, trend }: { icon: ReactNode; label: string; value: number; note: string; tone: string; trend?: ReactNode }) {
  return <div className="stat-card"><div className="stat-top"><span className={`stat-icon ${tone}`}>{icon}</span>{trend && <span className={`stat-trend ${tone}`}>{trend}</span>}</div><div className="stat-value">{value.toString().padStart(2, '0')}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></div>
}

function TaskCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
  return <article className="task-card" draggable onDragStart={(event) => event.dataTransfer.setData('taskId', String(task.id))} onClick={onOpen}>
    <div className="task-card-top"><span className={`priority-pill ${task.priority.toLowerCase()}`}><i />{task.priority.toLowerCase()}</span><button className="icon-button task-more" onClick={(event) => { event.stopPropagation(); onOpen() }}><MoreHorizontal size={16} /></button></div>
    <h3>{task.title}</h3>
    {task.description && <p className="task-description">{task.description}</p>}
    <div className="task-card-bottom"><span className={`due-date ${isOverdue(task.dueDate) && task.status !== 'DONE' ? 'overdue' : ''}`}><CalendarDays size={13} />{prettyDate(task.dueDate)}</span><div className="task-card-meta">{task.assignee ? <span className="mini-avatar" title={task.assignee.name}>{initials(task.assignee.name)}</span> : <span className="unassigned-avatar">?</span>}</div></div>
  </article>
}

type TaskFormData = { title: string; description: string; priority: string; dueDate: string | null; assigneeId: number | null }

function ModalFrame({ title, eyebrow, onClose, children, size = 'normal' }: { title: string; eyebrow?: string; onClose: () => void; children: ReactNode; size?: string }) {
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}><div className={`modal-card ${size}`}><div className="modal-header"><div>{eyebrow && <div className="modal-eyebrow">{eyebrow}</div>}<h2>{title}</h2></div><button className="icon-button modal-close" onClick={onClose}><X size={18} /></button></div>{children}</div></div>
}

function ProjectModal({ onClose, onSave }: { onClose: () => void; onSave: (data: { name: string; description: string; color: string }) => Promise<void> }) {
  const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [color, setColor] = useState('violet'); const [busy, setBusy] = useState(false)
  return <ModalFrame title="Create a project" eyebrow="NEW WORKSPACE" onClose={onClose}><form className="modal-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSave({ name: name.trim(), description: description.trim(), color }); setBusy(false) }}>
    <label>Project name<input autoFocus required maxLength={120} placeholder="e.g. Website redesign" value={name} onChange={(e) => setName(e.target.value)} /></label>
    <label>Description <span className="optional-label">Optional</span><textarea rows={3} maxLength={1000} placeholder="What are you and your team working on?" value={description} onChange={(e) => setDescription(e.target.value)} /></label>
    <div className="form-label">Choose a project color</div><div className="color-options">{PROJECT_COLORS.map((item) => <button key={item} type="button" className={`color-choice ${item} ${color === item ? 'chosen' : ''}`} onClick={() => setColor(item)} aria-label={`${item} color`}>{color === item && <Check size={15} />}</button>)}</div>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!name.trim() || busy}>{busy ? 'Creating…' : 'Create project'} <ArrowRight size={16} /></button></div>
  </form></ModalFrame>
}

function TaskModal({ members, onClose, onSave }: { members: Member[]; onClose: () => void; onSave: (data: TaskFormData) => Promise<void> }) {
  const [title, setTitle] = useState(''); const [description, setDescription] = useState(''); const [priority, setPriority] = useState('MEDIUM'); const [dueDate, setDueDate] = useState(''); const [assigneeId, setAssigneeId] = useState(''); const [busy, setBusy] = useState(false)
  return <ModalFrame title="Create a task" eyebrow="ADD TO PROJECT" onClose={onClose}><form className="modal-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSave({ title: title.trim(), description: description.trim(), priority, dueDate: dueDate || null, assigneeId: assigneeId ? Number(assigneeId) : null }); setBusy(false) }}>
    <label>Task name<input autoFocus required maxLength={180} placeholder="What needs to get done?" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
    <label>Description <span className="optional-label">Optional</span><textarea rows={3} maxLength={2000} placeholder="Add context, links, or a few details…" value={description} onChange={(e) => setDescription(e.target.value)} /></label>
    <div className="form-two-col"><label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as Task['priority'])}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label><label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label></div>
    <label>Assignee<select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}><option value="">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
    <div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!title.trim() || busy}>{busy ? 'Adding…' : 'Add task'} <Plus size={16} /></button></div>
  </form></ModalFrame>
}

function InviteModal({ onClose, onInvite }: { onClose: () => void; onInvite: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false)
  return <ModalFrame title="Invite a teammate" eyebrow="GROW YOUR TEAM" onClose={onClose}><form className="modal-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onInvite(email.trim()); setBusy(false) }}><div className="invite-callout"><Users size={18} /><p>Invite an existing TaskFlow user by email. They'll get access to this project's board and tasks.</p></div><label>Teammate email<input autoFocus type="email" required placeholder="teammate@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!email.includes('@') || busy}>{busy ? 'Inviting…' : 'Add teammate'} <ArrowRight size={16} /></button></div></form></ModalFrame>
}

function TaskDetailModal({ task, members, token, projectId, onClose, onSave, onDelete, onCommentAdded }: { task: Task; members: Member[]; token: string; projectId: number; onClose: () => void; onSave: (data: TaskFormData) => Promise<void>; onDelete: () => Promise<void>; onCommentAdded: (comment: Comment) => void }) {
  const [title, setTitle] = useState(task.title); const [description, setDescription] = useState(task.description || ''); const [priority, setPriority] = useState(task.priority); const [dueDate, setDueDate] = useState(task.dueDate || ''); const [assigneeId, setAssigneeId] = useState(task.assignee ? String(task.assignee.id) : '');
  const [comments, setComments] = useState<Comment[]>([]); const [commentText, setCommentText] = useState(''); const [commentBusy, setCommentBusy] = useState(false); const [busy, setBusy] = useState(false); const [commentError, setCommentError] = useState('')
  useEffect(() => { let active = true; taskApi.comments(token, projectId, task.id).then((data) => { if (active) setComments(data) }).catch((error) => { if (active) setCommentError(errorText(error)) }); return () => { active = false } }, [token, projectId, task.id])
  const sendComment = async (event: FormEvent) => { event.preventDefault(); if (!commentText.trim()) return; setCommentBusy(true); setCommentError(''); try { const comment = await taskApi.addComment(token, projectId, task.id, commentText.trim()); setComments((items) => [...items, comment]); setCommentText(''); onCommentAdded(comment) } catch (error) { setCommentError(errorText(error)) } finally { setCommentBusy(false) } }
  return <ModalFrame title="Task details" eyebrow="TASK OVERVIEW" onClose={onClose} size="wide"><div className="detail-grid"><form className="detail-edit" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSave({ title: title.trim(), description: description.trim(), priority, dueDate: dueDate || null, assigneeId: assigneeId ? Number(assigneeId) : null }); setBusy(false) }}>
    <label>Task title<input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} /></label><label>Description<textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add a little more detail…" /></label>
    <div className="form-two-col"><label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as Task['priority'])}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label><label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label></div>
    <label>Assignee<select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}><option value="">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
    <div className="detail-actions"><button type="button" className="delete-button" onClick={onDelete}>Delete task</button><button className="primary-button" disabled={!title.trim() || busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
  </form><section className="comments-panel"><div className="comments-title"><MessageCircle size={17} /><h3>Discussion</h3><span>{comments.length}</span></div><div className="comments-list">{comments.map((comment) => <div className="comment-item" key={comment.id}><div className="avatar comment-avatar">{initials(comment.author.name)}</div><div><div className="comment-author">{comment.author.name}<time>{new Date(comment.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</time></div><p>{comment.content}</p></div></div>)}{comments.length === 0 && <div className="comments-empty"><MessageCircle size={24} /><p>No comments yet.</p><span>Start the conversation with your team.</span></div>}</div><form className="comment-form" onSubmit={sendComment}><textarea rows={3} placeholder="Write a comment…" value={commentText} onChange={(e) => setCommentText(e.target.value)} /><div><span>{commentError}</span><button className="primary-button small-button" disabled={!commentText.trim() || commentBusy}>{commentBusy ? 'Sending…' : 'Send'} <ArrowRight size={14} /></button></div></form></section></div></ModalFrame>
}

function AuthScreen({ onAuth }: { onAuth: (token: string, user: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login'); const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { const result = mode === 'login' ? await authApi.login(email.trim(), password) : await authApi.register(name.trim(), email.trim(), password); onAuth(result.token, result.user) } catch (err) { setError(errorText(err)) } finally { setBusy(false) } }
  return <div className="auth-shell"><div className="auth-left"><div className="auth-brand"><div className="brand-mark">t.</div><span>taskflow<span className="brand-period">.</span></span></div><div className="auth-hero"><div className="hero-kicker"><span className="live-dot" /> A BETTER WAY TO WORK</div><h1>Good work<br />happens <em>together.</em></h1><p>One calm space for projects, people, and the progress that moves everything forward.</p><div className="auth-illustration"><div className="illus-window"><div className="illus-top"><i /><i /><i /><span>YOUR PROJECT BOARD</span></div><div className="illus-columns"><div><b>TO DO</b><i /><i /><i /></div><div><b>IN PROGRESS</b><i /><i /></div><div><b>DONE</b><i /><i /></div></div><div className="illus-spark">✳</div></div></div></div><div className="auth-left-footer"><span>Thoughtful tools for meaningful work.</span><span>© 2026 TaskFlow</span></div></div><div className="auth-right"><div className="auth-form-wrap"><div className="auth-form-eyebrow">YOUR WORKSPACE AWAITS</div><h2>{mode === 'login' ? 'Welcome back.' : 'Start something great.'}</h2><p className="auth-subtitle">{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Create your account and get moving.'}</p><form onSubmit={submit}>{mode === 'register' && <label>Your name<input autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></label>}<label>Email address<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>{error && <div className="form-error">{error}</div>}<button className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in to TaskFlow' : 'Create account'} <ArrowRight size={17} /></button></form><div className="auth-switch">{mode === 'login' ? 'New to TaskFlow?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></div><div className="auth-security"><ShieldCheck size={15} /> Your projects are private and secure.</div></div></div></div>
}
