import React, { useEffect, useRef, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { DocumentsView } from './components/DocumentsView';
import { LandingView } from './components/LandingView';
import { LoginModal, NewProjectModal, SignupModal } from './components/Modals';
import { ProjectsView } from './components/ProjectsView';
import { RevisionsView } from './components/RevisionsView';
import { TimelineView } from './components/TimelineView';
import type {
  DocumentStatus,
  ModalType,
  PhaseStatus,
  PortalView,
  Project,
  ProjectDocument,
  ProjectPhase,
  RevisionItem,
  RevisionStatus,
  UserAccount,
} from './types/archflow';
import {
  apiCreateDocument,
  apiCreatePhase,
  apiCreateProject,
  apiCreateRevision,
  apiDeleteDocument,
  apiDeletePhase,
  apiDeleteProject,
  apiDeleteRevision,
  apiListProjects,
  apiLogin,
  apiRegister,
  apiUpdateDocument,
  apiUpdatePhaseStatus,
  apiUpdateRevisionStatus,
  checkBackendHealth,
} from './utils/apiClient';
import {
  DEFAULT_USERS,
  authenticateUser,
  formatFileSize,
  getDisplayName,
  normalizeStoredProjects,
  registerUser,
} from './utils/portalLogic';

const STORAGE_KEYS = {
  USERS: 'ARCH_FLOW_USERS_V1',
  CURRENT_USER: 'ARCH_FLOW_CURRENT_USER_V1',
  PROJECTS: 'ARCH_FLOW_PROJECTS_V1',
  ACTIVE_PROJECT_ID: 'ARCH_FLOW_ACTIVE_PROJECT_ID_V1',
} as const;

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [mysqlEnabled, setMysqlEnabled] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [users, setUsers] = useState<UserAccount[]>(() => {
    const stored = readJsonStorage<UserAccount[] | null>(STORAGE_KEYS.USERS, null);
    return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_USERS;
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    const stored = readJsonStorage<UserAccount | null>(STORAGE_KEYS.CURRENT_USER, null);
    if (stored) return stored;
    return autostart ? DEFAULT_USERS[0] : null;
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    const stored = readJsonStorage<unknown>(STORAGE_KEYS.PROJECTS, null);
    return stored ? normalizeStoredProjects(stored) : [];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_PROJECT_ID) || '';
  });

  const [view, setView] = useState<PortalView>(() => (currentUser ? 'projects' : 'landing'));
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  // check if mysql backend (node or php) is online, else just use localStorage
  useEffect(() => {
    let active = true;
    checkBackendHealth().then((health) => {
      if (!active) return;
      if (health.mysqlConfigured) {
        setMysqlEnabled(true);
        setCurrentUser(null);
        setAuthToken(null);
        setProjects([]);
        setView('landing');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // save demo data to localStorage if there's no database connected
  useEffect(() => {
    if (mysqlEnabled) return;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users, mysqlEnabled]);

  useEffect(() => {
    if (mysqlEnabled) return;
    if (currentUser) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }, [currentUser, mysqlEnabled]);

  useEffect(() => {
    if (mysqlEnabled) return;
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  }, [projects, mysqlEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_PROJECT_ID, activeProjectId);
  }, [activeProjectId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
    }, 3000);
  };

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  const displayName = getDisplayName(currentUser);

  const handleLogin = async (
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (mysqlEnabled) {
      try {
        const res = await apiLogin(username, password);
        const loaded = await apiListProjects(res.token);
        setAuthToken(res.token);
        setCurrentUser(res.user);
        setProjects(loaded);
        setActiveProjectId(loaded[0]?.id || '');
        setActiveModal(null);
        setView('projects');
        showToast(`Welcome back, ${getDisplayName(res.user)}!`);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Incorrect credentials.',
        };
      }
    }

    const user = authenticateUser(users, username, password);
    if (!user) return { ok: false, error: 'Incorrect credentials.' };
    setCurrentUser(user);
    setActiveModal(null);
    setView('projects');
    showToast(`Welcome back, ${getDisplayName(user)}!`);
    return { ok: true };
  };

  const handleRegister = async (payload: {
    firstName: string;
    lastName: string;
    username: string;
    password: string;
  }) => {
    if (mysqlEnabled) {
      try {
        await apiRegister(payload);
        showToast('Account created! You can now log in.');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to create account.',
        };
      }
    }

    const result = registerUser(users, payload);
    if (result.ok && result.users) {
      setUsers(result.users);
      showToast('Account created! You can now log in.');
    }
    return { ok: result.ok, error: result.error };
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setCurrentUser(null);
    if (mysqlEnabled) {
      setProjects([]);
    }
    setView('landing');
    showToast('Signed out successfully.');
  };

  const handleCreateProject = async (newProj: Project, phasesRaw: string) => {
    if (mysqlEnabled && authToken) {
      try {
        const created = await apiCreateProject(authToken, {
          name: newProj.name,
          location: newProj.location,
          phase: newProj.phase,
          progress: newProj.progress,
          phasesRaw,
        });
        setProjects((prev) => [created, ...prev]);
        setActiveProjectId(created.id);
        setActiveModal(null);
        showToast(`Created project: ${created.name}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to create project.');
      }
      return;
    }

    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(newProj.id);
    setActiveModal(null);
    showToast(`Created project: ${newProj.name}`);
  };

  const handleDeleteProject = async (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (mysqlEnabled && authToken) {
      try {
        await apiDeleteProject(authToken, projectId);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to delete project.');
        return;
      }
    }

    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== projectId);
      if (activeProjectId === projectId) {
        setActiveProjectId(remaining[0]?.id || '');
      }
      return remaining;
    });
    if (target) {
      showToast(`Deleted project: ${target.name}`);
    }
  };

  const updateActiveProject = (updater: (proj: Project) => Project) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? updater(p) : p))
    );
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !activeProject) return;
    const today = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());

    if (mysqlEnabled && authToken) {
      try {
        const createdDocs: ProjectDocument[] = [];
        for (const file of Array.from(files)) {
          const doc = await apiCreateDocument(authToken, activeProject.id, {
            name: file.name,
            size: formatFileSize(file.size),
            date: today,
            status: 'In Review',
            isLatest: false,
          });
          createdDocs.push(doc);
        }
        updateActiveProject((proj) => ({
          ...proj,
          documents: [...createdDocs, ...proj.documents],
        }));
        showToast(`Uploaded ${createdDocs.length} document(s).`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to upload document.');
      }
      return;
    }

    const uploadedDocs: ProjectDocument[] = Array.from(files).map((file, idx) => ({
      id: `doc-${Date.now()}-${idx}`,
      name: file.name,
      size: formatFileSize(file.size),
      date: today,
      status: 'In Review',
      isLatest: false,
    }));

    updateActiveProject((proj) => ({
      ...proj,
      documents: [...uploadedDocs, ...proj.documents],
    }));
    showToast(`Uploaded ${uploadedDocs.length} document(s).`);
  };

  const handleChangeDocStatus = async (docId: string, status: DocumentStatus) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        await apiUpdateDocument(authToken, activeProject.id, docId, { status });
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update status.');
        return;
      }
    }
    updateActiveProject((proj) => ({
      ...proj,
      documents: proj.documents.map((d) =>
        d.id === docId ? { ...d, status } : d
      ),
    }));
  };

  const handleToggleLatestDoc = async (docId: string) => {
    if (!activeProject) return;
    const current = activeProject.documents.find((d) => d.id === docId);
    const nextLatest = !current?.isLatest;
    if (mysqlEnabled && authToken) {
      try {
        await apiUpdateDocument(authToken, activeProject.id, docId, {
          isLatest: nextLatest,
        });
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update version.');
        return;
      }
    }
    updateActiveProject((proj) => ({
      ...proj,
      documents: proj.documents.map((d) =>
        d.id === docId ? { ...d, isLatest: nextLatest } : d
      ),
    }));
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        await apiDeleteDocument(authToken, activeProject.id, docId);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to delete document.');
        return;
      }
    }
    updateActiveProject((proj) => ({
      ...proj,
      documents: proj.documents.filter((d) => d.id !== docId),
    }));
    showToast('Document removed.');
  };

  const handleAddPhase = async (phase: ProjectPhase) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        const created = await apiCreatePhase(authToken, activeProject.id, {
          name: phase.name,
          date: phase.date,
          status: phase.status,
        });
        updateActiveProject((proj) => ({
          ...proj,
          phases: [...proj.phases, created],
        }));
        showToast(`Added milestone: ${created.name}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to add milestone.');
      }
      return;
    }

    updateActiveProject((proj) => ({
      ...proj,
      phases: [...proj.phases, phase],
    }));
    showToast(`Added milestone: ${phase.name}`);
  };

  const handleChangePhaseStatus = async (phaseId: string, status: PhaseStatus) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        await apiUpdatePhaseStatus(authToken, activeProject.id, phaseId, status);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update milestone.');
        return;
      }
    }
    updateActiveProject((proj) => ({
      ...proj,
      phases: proj.phases.map((ph) =>
        ph.id === phaseId ? { ...ph, status } : ph
      ),
    }));
  };

  const handleDeletePhase = async (phaseId: string) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        await apiDeletePhase(authToken, activeProject.id, phaseId);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to delete milestone.');
        return;
      }
    }
    updateActiveProject((proj) => ({
      ...proj,
      phases: proj.phases.filter((ph) => ph.id !== phaseId),
    }));
    showToast('Milestone removed.');
  };

  const handleAddRevision = async (revision: RevisionItem) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        const created = await apiCreateRevision(authToken, activeProject.id, {
          title: revision.title,
          date: revision.date,
          status: revision.status,
        });
        updateActiveProject((proj) => ({
          ...proj,
          revisions: [created, ...proj.revisions],
        }));
        showToast(`Logged change request: ${created.title}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to add revision.');
      }
      return;
    }

    updateActiveProject((proj) => ({
      ...proj,
      revisions: [revision, ...proj.revisions],
    }));
    showToast(`Logged change request: ${revision.title}`);
  };

  const handleChangeRevisionStatus = async (
    revisionId: string,
    status: RevisionStatus
  ) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        await apiUpdateRevisionStatus(
          authToken,
          activeProject.id,
          revisionId,
          status
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update revision.');
        return;
      }
    }
    updateActiveProject((proj) => ({
      ...proj,
      revisions: proj.revisions.map((rev) =>
        rev.id === revisionId ? { ...rev, status } : rev
      ),
    }));
  };

  const handleDeleteRevision = async (revisionId: string) => {
    if (!activeProject) return;
    if (mysqlEnabled && authToken) {
      try {
        await apiDeleteRevision(authToken, activeProject.id, revisionId);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to delete revision.');
        return;
      }
    }
    updateActiveProject((proj) => ({
      ...proj,
      revisions: proj.revisions.filter((rev) => rev.id !== revisionId),
    }));
    showToast('Revision removed.');
  };

  const handleNavigate = (nextView: PortalView) => {
    if (nextView !== 'landing' && !currentUser) {
      setActiveModal('login');
      return;
    }
    if (
      (nextView === 'dashboard' ||
        nextView === 'documents' ||
        nextView === 'timeline' ||
        nextView === 'revisions') &&
      !activeProject
    ) {
      setView('projects');
      showToast('Create or select a project first.');
      return;
    }
    setView(nextView);
  };

  return (
    <div className="min-h-screen bg-[#06090f] text-slate-100">
      {/* popup message + active page */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed top-20 right-6 z-50 bg-[#101826] border border-slate-700/80 border-l-2 border-l-[#e5b53a] text-slate-100 px-5 py-3 rounded-[3px] shadow-2xl text-xs font-medium transition-all duration-200 pointer-events-none ${
          toastMessage
            ? 'translate-y-0 opacity-100'
            : '-translate-y-2 opacity-0'
        }`}
      >
        {toastMessage}
      </div>

      {view === 'landing' && (
        <LandingView
          isAuthenticated={Boolean(currentUser)}
          onOpenLogin={() => setActiveModal('login')}
          onGoToProjects={() => setView('projects')}
        />
      )}

      {view === 'projects' && currentUser && (
        <ProjectsView
          displayName={displayName}
          username={currentUser.username}
          projects={projects}
          onSelectProject={(projectId) => {
            setActiveProjectId(projectId);
            setView('dashboard');
          }}
          onDeleteProject={handleDeleteProject}
          onOpenNewProject={() => setActiveModal('newProject')}
          onNavigate={handleNavigate}
          onSignOut={handleSignOut}
        />
      )}

      {view === 'dashboard' && currentUser && activeProject && (
        <DashboardView
          displayName={displayName}
          project={activeProject}
          onNavigate={handleNavigate}
          onSignOut={handleSignOut}
        />
      )}

      {view === 'documents' && currentUser && activeProject && (
        <DocumentsView
          project={activeProject}
          onUploadFiles={handleUploadFiles}
          onChangeDocStatus={handleChangeDocStatus}
          onToggleLatest={handleToggleLatestDoc}
          onDeleteDoc={handleDeleteDoc}
          onNavigate={handleNavigate}
          onSignOut={handleSignOut}
        />
      )}

      {view === 'timeline' && currentUser && activeProject && (
        <TimelineView
          project={activeProject}
          onAddPhase={handleAddPhase}
          onChangePhaseStatus={handleChangePhaseStatus}
          onDeletePhase={handleDeletePhase}
          onNavigate={handleNavigate}
          onSignOut={handleSignOut}
        />
      )}

      {view === 'revisions' && currentUser && activeProject && (
        <RevisionsView
          project={activeProject}
          onAddRevision={handleAddRevision}
          onChangeRevisionStatus={handleChangeRevisionStatus}
          onDeleteRevision={handleDeleteRevision}
          onNavigate={handleNavigate}
          onSignOut={handleSignOut}
        />
      )}

      {activeModal === 'login' && (
        <LoginModal
          onClose={() => setActiveModal(null)}
          onLogin={handleLogin}
          onSwitchToSignup={() => setActiveModal('signup')}
        />
      )}

      {activeModal === 'signup' && (
        <SignupModal
          onClose={() => setActiveModal(null)}
          onRegister={handleRegister}
          onSwitchToLogin={() => setActiveModal('login')}
        />
      )}

      {activeModal === 'newProject' && (
        <NewProjectModal
          onClose={() => setActiveModal(null)}
          onCreate={handleCreateProject}
        />
      )}
    </div>
  );
}
