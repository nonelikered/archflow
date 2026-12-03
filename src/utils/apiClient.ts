import type {
  DocumentStatus,
  PhaseStatus,
  Project,
  ProjectDocument,
  ProjectPhase,
  RevisionItem,
  RevisionStatus,
  UserAccount,
} from '../types/archflow';

export interface AuthResponseUser {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
}

type BackendDriver = 'node' | 'php' | 'none';
let activeDriver: BackendDriver = 'none';

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers['X-Auth-Token'] = token;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Non-JSON response');
  }

  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// checks if node server or php api is running
export async function checkBackendHealth(): Promise<{
  ok: boolean;
  mysqlConfigured: boolean;
}> {
  try {
    const nodeHealth = await apiRequest<{ ok: boolean; mysqlConfigured: boolean }>(
      '/api/health'
    );
    if (nodeHealth.mysqlConfigured) {
      activeDriver = 'node';
      return nodeHealth;
    }
  } catch {
    // node mysql isn't running, try php next
  }

  try {
    const phpHealth = await apiRequest<{
      ok: boolean;
      php?: boolean;
      mysqlConfigured: boolean;
    }>('./api/index.php?action=health');
    if (phpHealth.php && phpHealth.mysqlConfigured) {
      activeDriver = 'php';
      return { ok: true, mysqlConfigured: true };
    }
  } catch {
    // no backend found, fall back to localStorage
  }

  activeDriver = 'none';
  return { ok: false, mysqlConfigured: false };
}

// api requests for login, projects, docs, phases, and revisions
export async function apiLogin(
  username: string,
  password: string
): Promise<{ token: string; user: UserAccount }> {
  const url =
    activeDriver === 'php' ? './api/index.php?action=login' : '/api/auth/login';
  const res = await apiRequest<{ token: string; user: AuthResponseUser }>(url, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return {
    token: res.token,
    user: { ...res.user, password: '' },
  };
}

export async function apiRegister(payload: {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
}): Promise<AuthResponseUser> {
  const url =
    activeDriver === 'php'
      ? './api/index.php?action=register'
      : '/api/auth/register';
  const res = await apiRequest<{ user: AuthResponseUser }>(url, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function apiListProjects(token: string): Promise<Project[]> {
  const url =
    activeDriver === 'php' ? './api/index.php?action=projects' : '/api/projects';
  const res = await apiRequest<{ projects: Project[] }>(url, {}, token);
  return res.projects;
}

export async function apiCreateProject(
  token: string,
  payload: {
    name: string;
    location: string;
    phase: string;
    progress: number;
    phasesRaw: string;
  }
): Promise<Project> {
  const url =
    activeDriver === 'php'
      ? './api/index.php?action=create_project'
      : '/api/projects';
  const res = await apiRequest<{ project: Project }>(
    url,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return res.project;
}

export async function apiDeleteProject(token: string, projectId: string) {
  if (activeDriver === 'php') {
    await apiRequest<{ ok: boolean }>(
      './api/index.php?action=delete_project',
      { method: 'POST', body: JSON.stringify({ projectId }) },
      token
    );
    return;
  }
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}`,
    { method: 'DELETE' },
    token
  );
}

export async function apiCreateDocument(
  token: string,
  projectId: string,
  payload: {
    name: string;
    size: string;
    date: string;
    status: DocumentStatus;
    isLatest?: boolean;
  }
): Promise<ProjectDocument> {
  if (activeDriver === 'php') {
    const res = await apiRequest<{ document: ProjectDocument }>(
      './api/index.php?action=create_document',
      { method: 'POST', body: JSON.stringify({ projectId, ...payload }) },
      token
    );
    return res.document;
  }
  const res = await apiRequest<{ document: ProjectDocument }>(
    `/api/projects/${encodeURIComponent(projectId)}/documents`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return res.document;
}

export async function apiUpdateDocument(
  token: string,
  projectId: string,
  docId: string,
  fields: { status?: DocumentStatus; isLatest?: boolean }
) {
  if (activeDriver === 'php') {
    await apiRequest<{ ok: boolean }>(
      './api/index.php?action=update_document',
      { method: 'POST', body: JSON.stringify({ projectId, docId, ...fields }) },
      token
    );
    return;
  }
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(docId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(fields),
    },
    token
  );
}

export async function apiDeleteDocument(
  token: string,
  projectId: string,
  docId: string
) {
  if (activeDriver === 'php') {
    await apiRequest<{ ok: boolean }>(
      './api/index.php?action=delete_document',
      { method: 'POST', body: JSON.stringify({ projectId, docId }) },
      token
    );
    return;
  }
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(docId)}`,
    { method: 'DELETE' },
    token
  );
}

export async function apiCreatePhase(
  token: string,
  projectId: string,
  payload: { name: string; date: string; status: PhaseStatus }
): Promise<ProjectPhase> {
  if (activeDriver === 'php') {
    const res = await apiRequest<{ phase: ProjectPhase }>(
      './api/index.php?action=create_phase',
      { method: 'POST', body: JSON.stringify({ projectId, ...payload }) },
      token
    );
    return res.phase;
  }
  const res = await apiRequest<{ phase: ProjectPhase }>(
    `/api/projects/${encodeURIComponent(projectId)}/phases`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return res.phase;
}

export async function apiUpdatePhaseStatus(
  token: string,
  projectId: string,
  phaseId: string,
  status: PhaseStatus
) {
  if (activeDriver === 'php') {
    await apiRequest<{ ok: boolean }>(
      './api/index.php?action=update_phase',
      { method: 'POST', body: JSON.stringify({ projectId, phaseId, status }) },
      token
    );
    return;
  }
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/phases/${encodeURIComponent(phaseId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    token
  );
}

export async function apiDeletePhase(
  token: string,
  projectId: string,
  phaseId: string
) {
  if (activeDriver === 'php') {
    await apiRequest<{ ok: boolean }>(
      './api/index.php?action=delete_phase',
      { method: 'POST', body: JSON.stringify({ projectId, phaseId }) },
      token
    );
    return;
  }
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/phases/${encodeURIComponent(phaseId)}`,
    { method: 'DELETE' },
    token
  );
}

export async function apiCreateRevision(
  token: string,
  projectId: string,
  payload: { title: string; date: string; status: RevisionStatus }
): Promise<RevisionItem> {
  if (activeDriver === 'php') {
    const res = await apiRequest<{ revision: RevisionItem }>(
      './api/index.php?action=create_revision',
      { method: 'POST', body: JSON.stringify({ projectId, ...payload }) },
      token
    );
    return res.revision;
  }
  const res = await apiRequest<{ revision: RevisionItem }>(
    `/api/projects/${encodeURIComponent(projectId)}/revisions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
  return res.revision;
}

export async function apiUpdateRevisionStatus(
  token: string,
  projectId: string,
  revisionId: string,
  status: RevisionStatus
) {
  if (activeDriver === 'php') {
    await apiRequest<{ ok: boolean }>(
      './api/index.php?action=update_revision',
      { method: 'POST', body: JSON.stringify({ projectId, revisionId, status }) },
      token
    );
    return;
  }
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/revisions/${encodeURIComponent(revisionId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    token
  );
}

export async function apiDeleteRevision(
  token: string,
  projectId: string,
  revisionId: string
) {
  if (activeDriver === 'php') {
    await apiRequest<{ ok: boolean }>(
      './api/index.php?action=delete_revision',
      { method: 'POST', body: JSON.stringify({ projectId, revisionId }) },
      token
    );
    return;
  }
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/revisions/${encodeURIComponent(revisionId)}`,
    { method: 'DELETE' },
    token
  );
}
