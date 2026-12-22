const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export type User = { id: number; name: string; email: string }
export type Project = { id: number; name: string; description: string; color: string; owner: User; memberCount: number; taskCount: number; createdAt: string; updatedAt: string }
export type Member = { id: number; name: string; email: string; role: string; joinedAt: string; owner: boolean }
export type Task = { id: number; title: string; description: string; status: 'TODO' | 'IN_PROGRESS' | 'DONE'; priority: 'LOW' | 'MEDIUM' | 'HIGH'; dueDate: string | null; assignee: User | null; creator: User; createdAt: string; updatedAt: string }
export type Comment = { id: number; content: string; author: User; createdAt: string }

type RequestOptions = RequestInit & { token?: string | null }
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, headers, ...rest } = options
  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })
  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try { const data = await response.json(); message = data.error || data.message || message } catch { /* response may be empty */ }
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export const authApi = {
  login: (email: string, password: string) => request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) => request<{ token: string; user: User }>('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  me: (token: string) => request<User>('/auth/me', { token }),
}
export const projectApi = {
  list: (token: string) => request<Project[]>('/projects', { token }),
  create: (token: string, body: { name: string; description: string; color: string }) => request<Project>('/projects', { token, method: 'POST', body: JSON.stringify(body) }),
  update: (token: string, id: number, body: { name: string; description: string; color: string }) => request<Project>(`/projects/${id}`, { token, method: 'PUT', body: JSON.stringify(body) }),
  remove: (token: string, id: number) => request<void>(`/projects/${id}`, { token, method: 'DELETE' }),
  members: (token: string, id: number) => request<Member[]>(`/projects/${id}/members`, { token }),
  addMember: (token: string, id: number, email: string, role: string) => request<Member>(`/projects/${id}/members`, { token, method: 'POST', body: JSON.stringify({ email, role }) }),
  removeMember: (token: string, id: number, userId: number) => request<void>(`/projects/${id}/members/${userId}`, { token, method: 'DELETE' }),
}
export const taskApi = {
  list: (token: string, projectId: number) => request<Task[]>(`/projects/${projectId}/tasks`, { token }),
  create: (token: string, projectId: number, body: object) => request<Task>(`/projects/${projectId}/tasks`, { token, method: 'POST', body: JSON.stringify(body) }),
  update: (token: string, projectId: number, taskId: number, body: object) => request<Task>(`/projects/${projectId}/tasks/${taskId}`, { token, method: 'PUT', body: JSON.stringify(body) }),
  status: (token: string, projectId: number, taskId: number, status: Task['status']) => request<Task>(`/projects/${projectId}/tasks/${taskId}/status`, { token, method: 'PATCH', body: JSON.stringify({ status }) }),
  remove: (token: string, projectId: number, taskId: number) => request<void>(`/projects/${projectId}/tasks/${taskId}`, { token, method: 'DELETE' }),
  comments: (token: string, projectId: number, taskId: number) => request<Comment[]>(`/projects/${projectId}/tasks/${taskId}/comments`, { token }),
  addComment: (token: string, projectId: number, taskId: number, content: string) => request<Comment>(`/projects/${projectId}/tasks/${taskId}/comments`, { token, method: 'POST', body: JSON.stringify({ content }) }),
}
