export type DocumentStatus = 'Pending' | 'In Review' | 'Approved';
export type PhaseStatus = 'Pending' | 'Active' | 'Done';
export type RevisionStatus = 'Pending' | 'In Review' | 'Approved';

export interface UserAccount {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  password: string;
}

export interface ProjectDocument {
  id: string;
  name: string;
  size: string;
  date: string;
  status: DocumentStatus;
  isLatest?: boolean;
}

export interface ProjectPhase {
  id: string;
  name: string;
  date: string;
  status: PhaseStatus;
}

export interface RevisionItem {
  id: string;
  title: string;
  date: string;
  status: RevisionStatus;
}

export interface Project {
  id: string;
  name: string;
  location: string;
  phase: string;
  progress: number;
  documents: ProjectDocument[];
  phases: ProjectPhase[];
  revisions: RevisionItem[];
}

export type PortalView =
  | 'landing'
  | 'projects'
  | 'dashboard'
  | 'documents'
  | 'timeline'
  | 'revisions';

export type ModalType = 'login' | 'signup' | 'newProject' | null;

export interface StatusMetrics {
  total: number;
  approved: number;
  inReview: number;
  pending: number;
}
