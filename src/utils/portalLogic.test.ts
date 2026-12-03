import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROJECTS,
  DEFAULT_USERS,
  authenticateUser,
  clampProgress,
  computeDocumentMetrics,
  computeRevisionMetrics,
  formatFileSize,
  normalizeStoredProjects,
  parsePhasesText,
  registerUser,
} from './portalLogic';

test('authenticateUser succeeds with valid credentials (case-insensitive username) and rejects invalid password', () => {
  const valid = authenticateUser(DEFAULT_USERS, 'Admin', 'password');
  assert.ok(valid);
  assert.equal(valid.username, 'admin');

  const invalid = authenticateUser(DEFAULT_USERS, 'admin', 'wrongpass');
  assert.equal(invalid, null);

  const missing = authenticateUser(DEFAULT_USERS, '', 'password');
  assert.equal(missing, null);
});

test('registerUser creates a new user and prevents duplicate usernames', () => {
  const res = registerUser(DEFAULT_USERS, {
    firstName: 'Maria',
    lastName: 'Santos',
    username: 'maria_arch',
    password: 'secret',
  });
  assert.equal(res.ok, true);
  assert.ok(res.users);
  assert.equal(res.users.length, DEFAULT_USERS.length + 1);

  const dup = registerUser(res.users, {
    firstName: 'Another',
    lastName: 'User',
    username: 'MARIA_ARCH',
    password: 'secret',
  });
  assert.equal(dup.ok, false);
  assert.match(dup.error ?? '', /already taken/i);
});

test('parsePhasesText parses pipe-delimited phases and defaults missing dates to TBD', () => {
  const phases = parsePhasesText('Site Visit | Mar 10\nDesign Phase\n  \nConstruction | Jun 2026');
  assert.equal(phases.length, 3);
  assert.equal(phases[0].name, 'Site Visit');
  assert.equal(phases[0].date, 'Mar 10');
  assert.equal(phases[0].status, 'Pending');
  assert.equal(phases[1].name, 'Design Phase');
  assert.equal(phases[1].date, 'TBD');
  assert.equal(phases[2].date, 'Jun 2026');
});

test('computeRevisionMetrics and computeDocumentMetrics calculate exact status counts', () => {
  const revMetrics = computeRevisionMetrics([
    { id: '1', title: 'A', date: 'May 1', status: 'Approved' },
    { id: '2', title: 'B', date: 'May 2', status: 'In Review' },
    { id: '3', title: 'C', date: 'May 3', status: 'Pending' },
    { id: '4', title: 'D', date: 'May 4', status: 'Pending' },
  ]);
  assert.deepEqual(revMetrics, { total: 4, approved: 1, inReview: 1, pending: 2 });

  const docMetrics = computeDocumentMetrics(DEFAULT_PROJECTS[0].documents);
  assert.equal(docMetrics.total, 2);
  assert.equal(docMetrics.approved, 1);
  assert.equal(docMetrics.inReview, 1);
  assert.equal(docMetrics.pending, 0);
});

test('clampProgress and formatFileSize handle boundary inputs cleanly', () => {
  assert.equal(clampProgress(-15), 0);
  assert.equal(clampProgress(145), 100);
  assert.equal(clampProgress('42.6'), 43);
  assert.equal(clampProgress('invalid'), 0);

  assert.equal(formatFileSize(512), '1 KB');
  assert.equal(formatFileSize(15360), '15 KB');
  assert.equal(formatFileSize(2.5 * 1024 * 1024), '2.5 MB');
});

test('normalizeStoredProjects migrates legacy status strings safely', () => {
  const normalized = normalizeStoredProjects([
    {
      id: 'legacy-1',
      name: 'Legacy Project',
      documents: [{ id: 'd1', name: 'Plan.pdf', size: '2 MB', date: 'Oct 1', status: 'In-Review' }],
      phases: [
        { id: 'p1', name: 'Drafting', date: 'Jan 1', status: 'Approved' },
        { id: 'p2', name: 'Permits', date: 'Feb 1', status: 'In-Progress' },
      ],
    },
  ]);

  assert.equal(normalized[0].documents[0].status, 'In Review');
  assert.equal(normalized[0].phases[0].status, 'Done');
  assert.equal(normalized[0].phases[1].status, 'Active');
  assert.deepEqual(normalized[0].revisions, []);
});
