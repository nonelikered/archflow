import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import {
  type AuthenticatedRequest,
  hashPassword,
  requireAuth,
  signSessionToken,
  verifyPassword,
} from './src/server/auth.ts';
import {
  createUserRecord,
  findUserByUsername,
  insertDocument,
  insertPhaseRecord,
  insertProject,
  insertRevisionRecord,
  isMysqlConfigured,
  listProjectsForUser,
  removeDocumentRecord,
  removePhaseRecord,
  removeProject,
  removeRevisionRecord,
  updateDocumentRecord,
  updatePhaseStatusRecord,
  updateRevisionStatusRecord,
  verifyProjectOwnership,
} from './src/server/db.ts';
import type {
  DocumentStatus,
  PhaseStatus,
  RevisionStatus,
} from './src/types/archflow.ts';
import { clampProgress, parsePhasesText } from './src/utils/portalLogic.ts';

const PORT = Number(process.env.PORT || 3000);
const VALID_DOC_STATUSES: ReadonlyArray<DocumentStatus> = [
  'Pending',
  'In Review',
  'Approved',
];
const VALID_PHASE_STATUSES: ReadonlyArray<PhaseStatus> = [
  'Pending',
  'Active',
  'Done',
];
const VALID_REV_STATUSES: ReadonlyArray<RevisionStatus> = [
  'Pending',
  'In Review',
  'Approved',
];

function ensureMysqlReady(res: express.Response): boolean {
  if (!isMysqlConfigured()) {
    res.status(503).json({
      error: 'MySQL is not configured. Set MYSQL_HOST, MYSQL_USER, and MYSQL_DATABASE in .env.',
    });
    return false;
  }
  return true;
}

function asTrimmedString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mysqlConfigured: isMysqlConfigured(),
    });
  });

  // login, signup, and current user routes
  app.post('/api/auth/register', async (req, res) => {
    if (!ensureMysqlReady(res)) return;
    const firstName = asTrimmedString(req.body?.firstName, 100);
    const lastName = asTrimmedString(req.body?.lastName, 100);
    const username = asTrimmedString(req.body?.username, 64);
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!firstName || !lastName || !username || !password) {
      res.status(400).json({ error: 'All fields are required.' });
      return;
    }
    if (password.length < 3 || password.length > 128) {
      res
        .status(400)
        .json({ error: 'Password must be between 3 and 128 characters.' });
      return;
    }

    try {
      const existing = await findUserByUsername(username);
      if (existing) {
        res.status(409).json({ error: 'Username is already taken.' });
        return;
      }

      const id = `user-${Date.now()}`;
      const passwordHash = hashPassword(password);
      await createUserRecord({
        id,
        firstName,
        lastName,
        username,
        passwordHash,
      });

      res.status(201).json({
        user: { id, firstName, lastName, username },
      });
    } catch (error) {
      console.error('Register failed:', error);
      res.status(500).json({ error: 'Unable to register account.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    if (!ensureMysqlReady(res)) return;
    const username = asTrimmedString(req.body?.username, 64);
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    try {
      const user = await findUserByUsername(username);
      if (!user || !verifyPassword(password, user.password_hash)) {
        res.status(401).json({ error: 'Incorrect credentials.' });
        return;
      }

      const token = signSessionToken({
        userId: user.id,
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
      });

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          firstName: user.first_name,
          lastName: user.last_name,
        },
      });
    } catch (error) {
      console.error('Login failed:', error);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.sessionUser });
  });

  // routes for projects, docs, phases, and revisions (login required)
  app.get('/api/projects', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!ensureMysqlReady(res)) return;
    try {
      const projects = await listProjectsForUser(req.sessionUser!.userId);
      res.json({ projects });
    } catch (error) {
      console.error('List projects failed:', error);
      res.status(500).json({ error: 'Unable to load projects.' });
    }
  });

  app.post('/api/projects', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!ensureMysqlReady(res)) return;
    const name = asTrimmedString(req.body?.name, 160);
    const location = asTrimmedString(req.body?.location, 160);
    const phase = asTrimmedString(req.body?.phase, 100);
    const progress = clampProgress(req.body?.progress ?? 0);
    const phasesRaw =
      typeof req.body?.phasesRaw === 'string' ? req.body.phasesRaw : '';

    if (!name || !location || !phase) {
      res
        .status(400)
        .json({ error: 'Project name, location, and phase are required.' });
      return;
    }

    const parsedPhases = parsePhasesText(phasesRaw);
    const project = {
      id: `proj-${Date.now()}`,
      name,
      location,
      phase,
      progress,
      documents: [],
      phases:
        parsedPhases.length > 0
          ? parsedPhases
          : [
              {
                id: `ph-${Date.now()}`,
                name: 'Site Visit & Surveying',
                date: 'TBD',
                status: 'Pending' as const,
              },
            ],
      revisions: [],
    };

    try {
      await insertProject(req.sessionUser!.userId, project);
      res.status(201).json({ project });
    } catch (error) {
      console.error('Create project failed:', error);
      res.status(500).json({ error: 'Unable to create project.' });
    }
  });

  app.delete(
    '/api/projects/:projectId',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }
        await removeProject(projectId, req.sessionUser!.userId);
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete project failed:', error);
        res.status(500).json({ error: 'Unable to delete project.' });
      }
    }
  );

  app.post(
    '/api/projects/:projectId/documents',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const name = asTrimmedString(req.body?.name, 255);
      const size = asTrimmedString(req.body?.size, 32) || '1 KB';
      const date = asTrimmedString(req.body?.date, 40) || 'Today';
      const status = VALID_DOC_STATUSES.includes(req.body?.status)
        ? (req.body.status as DocumentStatus)
        : 'In Review';

      if (!name) {
        res.status(400).json({ error: 'Document name is required.' });
        return;
      }

      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }

        const doc = {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          size,
          date,
          status,
          isLatest: Boolean(req.body?.isLatest),
        };
        await insertDocument(projectId, doc);
        res.status(201).json({ document: doc });
      } catch (error) {
        console.error('Insert document failed:', error);
        res.status(500).json({ error: 'Unable to save document.' });
      }
    }
  );

  app.patch(
    '/api/projects/:projectId/documents/:docId',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const docId = asTrimmedString(req.params.docId, 64);

      const updates: { status?: DocumentStatus; isLatest?: boolean } = {};
      if (req.body?.status !== undefined) {
        if (!VALID_DOC_STATUSES.includes(req.body.status)) {
          res.status(400).json({ error: 'Invalid document status.' });
          return;
        }
        updates.status = req.body.status;
      }
      if (typeof req.body?.isLatest === 'boolean') {
        updates.isLatest = req.body.isLatest;
      }

      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }
        await updateDocumentRecord(projectId, docId, updates);
        res.json({ ok: true });
      } catch (error) {
        console.error('Update document failed:', error);
        res.status(500).json({ error: 'Unable to update document.' });
      }
    }
  );

  app.delete(
    '/api/projects/:projectId/documents/:docId',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const docId = asTrimmedString(req.params.docId, 64);
      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }
        await removeDocumentRecord(projectId, docId);
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete document failed:', error);
        res.status(500).json({ error: 'Unable to delete document.' });
      }
    }
  );

  app.post(
    '/api/projects/:projectId/phases',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const name = asTrimmedString(req.body?.name, 200);
      const date = asTrimmedString(req.body?.date, 64) || 'TBD';
      const status = VALID_PHASE_STATUSES.includes(req.body?.status)
        ? (req.body.status as PhaseStatus)
        : 'Pending';

      if (!name) {
        res.status(400).json({ error: 'Phase name is required.' });
        return;
      }

      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }

        const phase = {
          id: `ph-${Date.now()}`,
          name,
          date,
          status,
        };
        await insertPhaseRecord(projectId, phase);
        res.status(201).json({ phase });
      } catch (error) {
        console.error('Add phase failed:', error);
        res.status(500).json({ error: 'Unable to add phase.' });
      }
    }
  );

  app.patch(
    '/api/projects/:projectId/phases/:phaseId',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const phaseId = asTrimmedString(req.params.phaseId, 64);
      const status = req.body?.status;

      if (!VALID_PHASE_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid phase status.' });
        return;
      }

      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }
        await updatePhaseStatusRecord(projectId, phaseId, status);
        res.json({ ok: true });
      } catch (error) {
        console.error('Update phase failed:', error);
        res.status(500).json({ error: 'Unable to update phase.' });
      }
    }
  );

  app.delete(
    '/api/projects/:projectId/phases/:phaseId',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const phaseId = asTrimmedString(req.params.phaseId, 64);
      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }
        await removePhaseRecord(projectId, phaseId);
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete phase failed:', error);
        res.status(500).json({ error: 'Unable to delete phase.' });
      }
    }
  );

  app.post(
    '/api/projects/:projectId/revisions',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const title = asTrimmedString(req.body?.title, 255);
      const date = asTrimmedString(req.body?.date, 64) || 'TBD';
      const status = VALID_REV_STATUSES.includes(req.body?.status)
        ? (req.body.status as RevisionStatus)
        : 'Pending';

      if (!title) {
        res.status(400).json({ error: 'Change request description is required.' });
        return;
      }

      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }

        const revision = {
          id: `rev-${Date.now()}`,
          title,
          date,
          status,
        };
        await insertRevisionRecord(projectId, revision);
        res.status(201).json({ revision });
      } catch (error) {
        console.error('Add revision failed:', error);
        res.status(500).json({ error: 'Unable to add revision.' });
      }
    }
  );

  app.patch(
    '/api/projects/:projectId/revisions/:revisionId',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const revisionId = asTrimmedString(req.params.revisionId, 64);
      const status = req.body?.status;

      if (!VALID_REV_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid revision status.' });
        return;
      }

      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }
        await updateRevisionStatusRecord(projectId, revisionId, status);
        res.json({ ok: true });
      } catch (error) {
        console.error('Update revision failed:', error);
        res.status(500).json({ error: 'Unable to update revision.' });
      }
    }
  );

  app.delete(
    '/api/projects/:projectId/revisions/:revisionId',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      if (!ensureMysqlReady(res)) return;
      const projectId = asTrimmedString(req.params.projectId, 64);
      const revisionId = asTrimmedString(req.params.revisionId, 64);
      try {
        const owns = await verifyProjectOwnership(
          projectId,
          req.sessionUser!.userId
        );
        if (!owns) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }
        await removeRevisionRecord(projectId, revisionId);
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete revision failed:', error);
        res.status(500).json({ error: 'Unable to delete revision.' });
      }
    }
  );

  // run vite in dev or serve the built dist folder
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARCH-FLOW server listening on http://localhost:${PORT}`);
  });
}

startServer();
