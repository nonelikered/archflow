import type {
  DocumentStatus,
  PhaseStatus,
  Project,
  ProjectDocument,
  ProjectPhase,
  RevisionItem,
  RevisionStatus,
  StatusMetrics,
  UserAccount,
} from '../types/archflow';

// default demo login + sample projects for offline mode
export const DEFAULT_USERS: UserAccount[] = [
  {
    id: 'user-admin',
    firstName: 'Carlos',
    lastName: 'Grumo',
    username: 'admin',
    password: 'password',
  },
];

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    name: 'Residencia De La Cruz',
    location: 'Banilad, Cebu City',
    phase: 'Design Phase',
    progress: 35,
    documents: [
      {
        id: 'doc-1',
        name: 'Architectural_Blueprints_v2.pdf',
        size: '12.4 MB',
        date: 'Oct 24, 2026',
        status: 'Approved',
        isLatest: true,
      },
      {
        id: 'doc-2',
        name: 'Structural_Calculation_Report.dwg',
        size: '8.1 MB',
        date: 'Oct 29, 2026',
        status: 'In Review',
        isLatest: false,
      },
    ],
    phases: [
      { id: 'ph-1', name: 'Site Visit & Soil Testing', date: 'Mar 10, 2026', status: 'Done' },
      { id: 'ph-2', name: 'Schematic Architecture Drafts', date: 'Apr 05, 2026', status: 'Done' },
      { id: 'ph-3', name: 'Structural Permitting & Approval', date: 'Jun 2026', status: 'Active' },
    ],
    revisions: [
      { id: 'rev-1', title: 'Increase living room width +0.5m', date: 'May 15', status: 'Approved' },
      { id: 'rev-2', title: 'Adjust facade louver spacing to 150mm', date: 'Jun 02', status: 'In Review' },
    ],
  },
  {
    id: 'proj-2',
    name: 'Lucent Office Tower',
    location: 'IT Park, Cebu',
    phase: 'Permits & Approvals',
    progress: 50,
    documents: [
      {
        id: 'doc-201',
        name: 'Zoning_Compliance_Set.pdf',
        size: '5.8 MB',
        date: 'Sep 18, 2026',
        status: 'Approved',
        isLatest: true,
      },
    ],
    phases: [
      { id: 'ph-201', name: 'Zoning Clearance', date: 'Jan 15, 2026', status: 'Done' },
      { id: 'ph-202', name: 'Fire Safety Approval', date: 'May 20, 2026', status: 'Active' },
      { id: 'ph-203', name: 'Structural Peer Review', date: 'Jul 2026', status: 'Pending' },
    ],
    revisions: [
      { id: 'rev-201', title: 'Add secondary fire egress stairwell on East wing', date: 'Apr 12', status: 'Pending' },
    ],
  },
  {
    id: 'proj-3',
    name: 'Verde Eco Villa',
    location: 'Mandaue City',
    phase: 'Construction',
    progress: 70,
    documents: [
      {
        id: 'doc-301',
        name: 'Solar_Roof_Framing_Detail.dwg',
        size: '9.3 MB',
        date: 'Aug 14, 2026',
        status: 'Approved',
        isLatest: true,
      },
    ],
    phases: [
      { id: 'ph-301', name: 'Foundation Pouring', date: 'Feb 10, 2026', status: 'Done' },
      { id: 'ph-302', name: 'Framing & Masonry', date: 'Aug 2026', status: 'Active' },
      { id: 'ph-303', name: 'Interior Millwork & Finishes', date: 'Oct 2026', status: 'Pending' },
    ],
    revisions: [],
  },
];

// helper functions for login check, progress %, dates, and status counts
export function authenticateUser(
  users: UserAccount[],
  usernameInput: string,
  passwordInput: string
): UserAccount | null {
  const normalizedUser = usernameInput.trim().toLowerCase();
  if (!normalizedUser || !passwordInput) {
    return null;
  }
  const found = users.find(
    (u) => u.username.trim().toLowerCase() === normalizedUser && u.password === passwordInput
  );
  return found ?? null;
}

export interface RegisterResult {
  ok: boolean;
  error?: string;
  user?: UserAccount;
  users?: UserAccount[];
}

export function registerUser(
  users: UserAccount[],
  input: { firstName: string; lastName: string; username: string; password: string }
): RegisterResult {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const username = input.username.trim();
  const password = input.password;

  if (!firstName || !lastName || !username || !password) {
    return { ok: false, error: 'All fields are required.' };
  }

  if (password.length < 3) {
    return { ok: false, error: 'Password must be at least 3 characters.' };
  }

  const exists = users.some((u) => u.username.trim().toLowerCase() === username.toLowerCase());
  if (exists) {
    return { ok: false, error: 'Username is already taken.' };
  }

  const newUser: UserAccount = {
    id: `user-${Date.now()}`,
    firstName,
    lastName,
    username,
    password,
  };

  return {
    ok: true,
    user: newUser,
    users: [...users, newUser],
  };
}

export function getDisplayName(user: UserAccount | null): string {
  if (!user) return 'Guest';
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || user.username;
}

export function clampProgress(value: number | string): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.min(100, Math.round(parsed)));
}

export function parsePhasesText(rawText: string): ProjectPhase[] {
  const lines = rawText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return lines.map((line, index) => {
    const [rawName, rawDate] = line.split('|');
    const name = (rawName ?? '').trim() || line;
    const date = (rawDate ?? '').trim() || 'TBD';
    return {
      id: `ph-${Date.now()}-${index}`,
      name,
      date,
      status: 'Pending' as PhaseStatus,
    };
  });
}

export function computeRevisionMetrics(revisions: RevisionItem[]): StatusMetrics {
  return {
    total: revisions.length,
    approved: revisions.filter((r) => r.status === 'Approved').length,
    inReview: revisions.filter((r) => r.status === 'In Review').length,
    pending: revisions.filter((r) => r.status === 'Pending').length,
  };
}

export function computeDocumentMetrics(documents: ProjectDocument[]): StatusMetrics {
  return {
    total: documents.length,
    approved: documents.filter((d) => d.status === 'Approved').length,
    inReview: documents.filter((d) => d.status === 'In Review').length,
    pending: documents.filter((d) => d.status === 'Pending').length,
  };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '1 KB';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export function normalizeStoredProjects(raw: unknown): Project[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    const proj = item as Partial<Project>;
    const documents: ProjectDocument[] = Array.isArray(proj.documents)
      ? proj.documents.map((d, dIdx) => ({
          id: d.id || `doc-${idx}-${dIdx}`,
          name: d.name || 'Untitled Document',
          size: d.size || '—',
          date: d.date || 'TBD',
          status: normalizeDocOrRevisionStatus((d as { status?: string }).status) as DocumentStatus,
          isLatest: Boolean(d.isLatest),
        }))
      : [];

    const phases: ProjectPhase[] = Array.isArray(proj.phases)
      ? proj.phases.map((ph, pIdx) => ({
          id: ph.id || `ph-${idx}-${pIdx}`,
          name: ph.name || 'Milestone',
          date: ph.date || 'TBD',
          status: normalizePhaseStatus((ph as { status?: string }).status),
        }))
      : [];

    const revisions: RevisionItem[] = Array.isArray(proj.revisions)
      ? proj.revisions.map((rev, rIdx) => ({
          id: rev.id || `rev-${idx}-${rIdx}`,
          title: rev.title || 'Change request',
          date: rev.date || 'TBD',
          status: normalizeDocOrRevisionStatus((rev as { status?: string }).status) as RevisionStatus,
        }))
      : [];

    return {
      id: proj.id || `proj-${idx}-${Date.now()}`,
      name: proj.name || 'Untitled Project',
      location: proj.location || 'Location TBD',
      phase: proj.phase || 'Planning',
      progress: clampProgress(proj.progress ?? 0),
      documents,
      phases,
      revisions,
    };
  });
}

function normalizeDocOrRevisionStatus(status?: string): 'Pending' | 'In Review' | 'Approved' {
  if (!status) return 'Pending';
  const lower = status.toLowerCase();
  if (lower === 'approved') return 'Approved';
  if (lower === 'in-review' || lower === 'in review') return 'In Review';
  return 'Pending';
}

function normalizePhaseStatus(status?: string): PhaseStatus {
  if (!status) return 'Pending';
  const lower = status.toLowerCase();
  if (lower === 'done' || lower === 'approved' || lower === 'completed') return 'Done';
  if (lower === 'active' || lower === 'in-progress' || lower === 'in progress') return 'Active';
  return 'Pending';
}
