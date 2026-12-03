import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import type {
  DocumentStatus,
  PhaseStatus,
  Project,
  ProjectDocument,
  ProjectPhase,
  RevisionItem,
  RevisionStatus,
} from '../types/archflow.ts';

declare global {
  var _archFlowMysqlPool: Pool | undefined;
}

// setup mysql connection pool
export function isMysqlConfigured(): boolean {
  return Boolean(
    process.env.MYSQL_HOST &&
      process.env.MYSQL_USER &&
      process.env.MYSQL_DATABASE
  );
}

export function getMysqlPool(): Pool {
  if (!isMysqlConfigured()) {
    throw new Error('MySQL environment variables are not configured.');
  }
  if (!global._archFlowMysqlPool) {
    global._archFlowMysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return global._archFlowMysqlPool;
}

interface DbUserRow extends RowDataPacket {
  id: string;
  first_name: string;
  last_name: string;
  username: string;
  password_hash: string;
}

interface DbProjectRow extends RowDataPacket {
  id: string;
  user_id: string;
  name: string;
  location: string;
  phase: string;
  progress: number;
}

interface DbDocumentRow extends RowDataPacket {
  id: string;
  project_id: string;
  name: string;
  size: string;
  uploaded_date: string;
  status: DocumentStatus;
  is_latest: number;
}

interface DbPhaseRow extends RowDataPacket {
  id: string;
  project_id: string;
  name: string;
  target_date: string;
  status: PhaseStatus;
  sort_order: number;
}

interface DbRevisionRow extends RowDataPacket {
  id: string;
  project_id: string;
  title: string;
  logged_date: string;
  status: RevisionStatus;
}

export async function findUserByUsername(username: string) {
  try {
    const pool = getMysqlPool();
    const [rows] = await pool.execute<DbUserRow[]>(
      'SELECT id, first_name, last_name, username, password_hash FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
      [username.trim()]
    );
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed (findUserByUsername):', error);
    throw new Error('Unable to query user records.', { cause: error });
  }
}

export async function createUserRecord(input: {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  passwordHash: string;
}) {
  const pool = getMysqlPool();
  try {
    await pool.execute(
      'INSERT INTO users (id, first_name, last_name, username, password_hash) VALUES (?, ?, ?, ?, ?)',
      [
        input.id,
        input.firstName,
        input.lastName,
        input.username,
        input.passwordHash,
      ]
    );
  } catch (error) {
    console.error('Database write failed (createUserRecord):', error);
    throw new Error('Unable to create user account.', { cause: error });
  }
}

export async function listProjectsForUser(userId: string): Promise<Project[]> {
  try {
    const pool = getMysqlPool();
    const [projRows] = await pool.execute<DbProjectRow[]>(
      'SELECT id, user_id, name, location, phase, progress FROM projects WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    if (projRows.length === 0) return [];

    const projectIds = projRows.map((p) => p.id);
    const placeholders = projectIds.map(() => '?').join(', ');

    const [docRows] = await pool.execute<DbDocumentRow[]>(
      `SELECT id, project_id, name, size, uploaded_date, status, is_latest FROM project_documents WHERE project_id IN (${placeholders}) ORDER BY created_at DESC`,
      projectIds
    );
    const [phaseRows] = await pool.execute<DbPhaseRow[]>(
      `SELECT id, project_id, name, target_date, status, sort_order FROM project_phases WHERE project_id IN (${placeholders}) ORDER BY sort_order ASC, created_at ASC`,
      projectIds
    );
    const [revRows] = await pool.execute<DbRevisionRow[]>(
      `SELECT id, project_id, title, logged_date, status FROM project_revisions WHERE project_id IN (${placeholders}) ORDER BY created_at DESC`,
      projectIds
    );

    return projRows.map((p) => ({
      id: p.id,
      name: p.name,
      location: p.location,
      phase: p.phase,
      progress: Number(p.progress),
      documents: docRows
        .filter((d) => d.project_id === p.id)
        .map<ProjectDocument>((d) => ({
          id: d.id,
          name: d.name,
          size: d.size,
          date: d.uploaded_date,
          status: d.status,
          isLatest: Boolean(d.is_latest),
        })),
      phases: phaseRows
        .filter((ph) => ph.project_id === p.id)
        .map<ProjectPhase>((ph) => ({
          id: ph.id,
          name: ph.name,
          date: ph.target_date,
          status: ph.status,
        })),
      revisions: revRows
        .filter((r) => r.project_id === p.id)
        .map<RevisionItem>((r) => ({
          id: r.id,
          title: r.title,
          date: r.logged_date,
          status: r.status,
        })),
    }));
  } catch (error) {
    console.error('Database query failed (listProjectsForUser):', error);
    throw new Error('Unable to load projects.', { cause: error });
  }
}

export async function verifyProjectOwnership(
  projectId: string,
  userId: string
): Promise<boolean> {
  try {
    const pool = getMysqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM projects WHERE id = ? AND user_id = ? LIMIT 1',
      [projectId, userId]
    );
    return rows.length > 0;
  } catch (error) {
    console.error('Database query failed (verifyProjectOwnership):', error);
    throw new Error('Unable to verify project access.', { cause: error });
  }
}

export async function insertProject(userId: string, project: Project) {
  const pool = getMysqlPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      'INSERT INTO projects (id, user_id, name, location, phase, progress) VALUES (?, ?, ?, ?, ?, ?)',
      [
        project.id,
        userId,
        project.name,
        project.location,
        project.phase,
        project.progress,
      ]
    );
    for (let i = 0; i < project.phases.length; i++) {
      const ph = project.phases[i];
      await conn.execute(
        'INSERT INTO project_phases (id, project_id, name, target_date, status, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
        [ph.id, project.id, ph.name, ph.date, ph.status, i]
      );
    }
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    console.error('Database write failed (insertProject):', error);
    throw new Error('Unable to create project.', { cause: error });
  } finally {
    conn.release();
  }
}

export async function removeProject(projectId: string, userId: string) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'DELETE FROM projects WHERE id = ? AND user_id = ?',
      [projectId, userId]
    );
  } catch (error) {
    console.error('Database delete failed (removeProject):', error);
    throw new Error('Unable to delete project.', { cause: error });
  }
}

export async function insertDocument(
  projectId: string,
  doc: ProjectDocument
) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'INSERT INTO project_documents (id, project_id, name, size, uploaded_date, status, is_latest) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        doc.id,
        projectId,
        doc.name,
        doc.size,
        doc.date,
        doc.status,
        doc.isLatest ? 1 : 0,
      ]
    );
  } catch (error) {
    console.error('Database insert failed (insertDocument):', error);
    throw new Error('Unable to save document.', { cause: error });
  }
}

export async function updateDocumentRecord(
  projectId: string,
  docId: string,
  fields: { status?: DocumentStatus; isLatest?: boolean }
) {
  try {
    const pool = getMysqlPool();
    if (fields.status !== undefined) {
      await pool.execute(
        'UPDATE project_documents SET status = ? WHERE id = ? AND project_id = ?',
        [fields.status, docId, projectId]
      );
    }
    if (fields.isLatest !== undefined) {
      await pool.execute(
        'UPDATE project_documents SET is_latest = ? WHERE id = ? AND project_id = ?',
        [fields.isLatest ? 1 : 0, docId, projectId]
      );
    }
  } catch (error) {
    console.error('Database update failed (updateDocumentRecord):', error);
    throw new Error('Unable to update document.', { cause: error });
  }
}

export async function removeDocumentRecord(projectId: string, docId: string) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'DELETE FROM project_documents WHERE id = ? AND project_id = ?',
      [docId, projectId]
    );
  } catch (error) {
    console.error('Database delete failed (removeDocumentRecord):', error);
    throw new Error('Unable to delete document.', { cause: error });
  }
}

export async function insertPhaseRecord(
  projectId: string,
  phase: ProjectPhase
) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'INSERT INTO project_phases (id, project_id, name, target_date, status, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [phase.id, projectId, phase.name, phase.date, phase.status, 99]
    );
  } catch (error) {
    console.error('Database insert failed (insertPhaseRecord):', error);
    throw new Error('Unable to add timeline phase.', { cause: error });
  }
}

export async function updatePhaseStatusRecord(
  projectId: string,
  phaseId: string,
  status: PhaseStatus
) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'UPDATE project_phases SET status = ? WHERE id = ? AND project_id = ?',
      [status, phaseId, projectId]
    );
  } catch (error) {
    console.error('Database update failed (updatePhaseStatusRecord):', error);
    throw new Error('Unable to update phase status.', { cause: error });
  }
}

export async function removePhaseRecord(projectId: string, phaseId: string) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'DELETE FROM project_phases WHERE id = ? AND project_id = ?',
      [phaseId, projectId]
    );
  } catch (error) {
    console.error('Database delete failed (removePhaseRecord):', error);
    throw new Error('Unable to delete phase.', { cause: error });
  }
}

export async function insertRevisionRecord(
  projectId: string,
  revision: RevisionItem
) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'INSERT INTO project_revisions (id, project_id, title, logged_date, status) VALUES (?, ?, ?, ?, ?)',
      [
        revision.id,
        projectId,
        revision.title,
        revision.date,
        revision.status,
      ]
    );
  } catch (error) {
    console.error('Database insert failed (insertRevisionRecord):', error);
    throw new Error('Unable to add revision.', { cause: error });
  }
}

export async function updateRevisionStatusRecord(
  projectId: string,
  revisionId: string,
  status: RevisionStatus
) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'UPDATE project_revisions SET status = ? WHERE id = ? AND project_id = ?',
      [status, revisionId, projectId]
    );
  } catch (error) {
    console.error('Database update failed (updateRevisionStatusRecord):', error);
    throw new Error('Unable to update revision status.', { cause: error });
  }
}

export async function removeRevisionRecord(
  projectId: string,
  revisionId: string
) {
  try {
    const pool = getMysqlPool();
    await pool.execute(
      'DELETE FROM project_revisions WHERE id = ? AND project_id = ?',
      [revisionId, projectId]
    );
  } catch (error) {
    console.error('Database delete failed (removeRevisionRecord):', error);
    throw new Error('Unable to delete revision.', { cause: error });
  }
}
