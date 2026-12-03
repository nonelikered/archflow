<?php
// php + mysql api for xampp or school web hosting

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/config.php';

function jsonOut($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function getJsonBody() {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode($data) {
    $remainder = strlen($data) % 4;
    if ($remainder) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/'));
}

function signToken($user) {
    $payload = [
        'userId' => $user['id'],
        'username' => $user['username'],
        'firstName' => $user['first_name'],
        'lastName' => $user['last_name'],
        'exp' => time() + (60 * 60 * 24 * 7),
    ];
    $encoded = base64UrlEncode(json_encode($payload));
    $sig = base64UrlEncode(hash_hmac('sha256', $encoded, getSessionSecret(), true));
    return $encoded . '.' . $sig;
}

function getBearerToken() {
    $header = '';
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $header = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['HTTP_X_AUTH_TOKEN'])) {
        return trim($_SERVER['HTTP_X_AUTH_TOKEN']);
    } elseif (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            $lower = strtolower($k);
            if ($lower === 'authorization') {
                $header = $v;
                break;
            }
            if ($lower === 'x-auth-token') {
                return trim($v);
            }
        }
    }
    if (stripos($header, 'Bearer ') === 0) {
        return trim(substr($header, 7));
    }
    return '';
}

function requireAuthUser() {
    $token = getBearerToken();
    if ($token === '') {
        jsonOut(['error' => 'Unauthorized: Missing token'], 401);
    }
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        jsonOut(['error' => 'Unauthorized: Invalid token'], 401);
    }
    list($encoded, $sig) = $parts;
    $expected = base64UrlEncode(hash_hmac('sha256', $encoded, getSessionSecret(), true));
    if (!hash_equals($expected, $sig)) {
        jsonOut(['error' => 'Unauthorized: Invalid token signature'], 401);
    }
    $payload = json_decode(base64UrlDecode($encoded), true);
    if (!is_array($payload) || empty($payload['userId']) || empty($payload['exp']) || time() > $payload['exp']) {
        jsonOut(['error' => 'Unauthorized: Session expired'], 401);
    }
    return $payload;
}

function verifyProjectOwner($pdo, $projectId, $userId) {
    $stmt = $pdo->prepare('SELECT id FROM projects WHERE id = ? AND user_id = ? LIMIT 1');
    $stmt->execute([$projectId, $userId]);
    return (bool)$stmt->fetch();
}

function parsePhasesText($raw) {
    $lines = preg_split('/\r\n|\r|\n/', (string)$raw);
    $phases = [];
    $idx = 0;
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '') continue;
        $parts = explode('|', $trimmed, 2);
        $name = trim($parts[0]);
        $date = isset($parts[1]) && trim($parts[1]) !== '' ? trim($parts[1]) : 'TBD';
        $phases[] = [
            'id' => 'ph-' . round(microtime(true) * 1000) . '-' . $idx,
            'name' => $name !== '' ? $name : $trimmed,
            'date' => $date,
            'status' => 'Pending',
        ];
        $idx++;
    }
    return $phases;
}

$action = isset($_GET['action']) ? $_GET['action'] : 'health';
$method = $_SERVER['REQUEST_METHOD'];

if ($action === 'health') {
    try {
        $pdo = getMysqlPdo();
        $pdo->query('SELECT 1');
        jsonOut(['ok' => true, 'php' => true, 'mysqlConfigured' => true]);
    } catch (Throwable $e) {
        jsonOut(['ok' => true, 'php' => true, 'mysqlConfigured' => false]);
    }
}

try {
    $pdo = getMysqlPdo();
} catch (Throwable $e) {
    jsonOut(['error' => 'Database connection failed. Check api/config.php settings.'], 503);
}

$body = getJsonBody();

// signup and login
if ($action === 'register' && $method === 'POST') {
    $firstName = trim((string)($body['firstName'] ?? ''));
    $lastName = trim((string)($body['lastName'] ?? ''));
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');

    if ($firstName === '' || $lastName === '' || $username === '' || $password === '') {
        jsonOut(['error' => 'All fields are required.'], 400);
    }
    if (strlen($password) < 3 || strlen($password) > 128) {
        jsonOut(['error' => 'Password must be between 3 and 128 characters.'], 400);
    }

    $check = $pdo->prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1');
    $check->execute([$username]);
    if ($check->fetch()) {
        jsonOut(['error' => 'Username is already taken.'], 409);
    }

    $id = 'user-' . round(microtime(true) * 1000);
    $hash = password_hash($password, PASSWORD_DEFAULT);

    try {
        $ins = $pdo->prepare('INSERT INTO users (id, first_name, last_name, username, password_hash) VALUES (?, ?, ?, ?, ?)');
        $ins->execute([$id, substr($firstName, 0, 100), substr($lastName, 0, 100), substr($username, 0, 64), $hash]);
        jsonOut(['user' => ['id' => $id, 'firstName' => $firstName, 'lastName' => $lastName, 'username' => $username]], 201);
    } catch (Throwable $e) {
        jsonOut(['error' => 'Unable to register account.'], 500);
    }
}

if ($action === 'login' && $method === 'POST') {
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');
    if ($username === '' || $password === '') {
        jsonOut(['error' => 'Username and password are required.'], 400);
    }

    $stmt = $pdo->prepare('SELECT id, first_name, last_name, username, password_hash FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1');
    $stmt->execute([$username]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) {
        jsonOut(['error' => 'Incorrect credentials.'], 401);
    }

    $token = signToken($user);
    jsonOut([
        'token' => $token,
        'user' => [
            'id' => $user['id'],
            'username' => $user['username'],
            'firstName' => $user['first_name'],
            'lastName' => $user['last_name'],
        ],
    ]);
}

// routes below need a valid login token
$sessionUser = requireAuthUser();
$userId = $sessionUser['userId'];

if ($action === 'projects' && $method === 'GET') {
    $stmt = $pdo->prepare('SELECT id, name, location, phase, progress FROM projects WHERE user_id = ? ORDER BY created_at DESC');
    $stmt->execute([$userId]);
    $projRows = $stmt->fetchAll();

    if (count($projRows) === 0) {
        jsonOut(['projects' => []]);
    }

    $ids = array_column($projRows, 'id');
    $placeholders = implode(',', array_fill(0, count($ids), '?'));

    $docStmt = $pdo->prepare("SELECT id, project_id, name, size, uploaded_date, status, is_latest FROM project_documents WHERE project_id IN ($placeholders) ORDER BY created_at DESC");
    $docStmt->execute($ids);
    $docRows = $docStmt->fetchAll();

    $phStmt = $pdo->prepare("SELECT id, project_id, name, target_date, status FROM project_phases WHERE project_id IN ($placeholders) ORDER BY sort_order ASC, created_at ASC");
    $phStmt->execute($ids);
    $phRows = $phStmt->fetchAll();

    $revStmt = $pdo->prepare("SELECT id, project_id, title, logged_date, status FROM project_revisions WHERE project_id IN ($placeholders) ORDER BY created_at DESC");
    $revStmt->execute($ids);
    $revRows = $revStmt->fetchAll();

    $projects = [];
    foreach ($projRows as $p) {
        $pid = $p['id'];
        $docs = [];
        foreach ($docRows as $d) {
            if ($d['project_id'] === $pid) {
                $docs[] = [
                    'id' => $d['id'],
                    'name' => $d['name'],
                    'size' => $d['size'],
                    'date' => $d['uploaded_date'],
                    'status' => $d['status'],
                    'isLatest' => (bool)$d['is_latest'],
                ];
            }
        }
        $phases = [];
        foreach ($phRows as $ph) {
            if ($ph['project_id'] === $pid) {
                $phases[] = [
                    'id' => $ph['id'],
                    'name' => $ph['name'],
                    'date' => $ph['target_date'],
                    'status' => $ph['status'],
                ];
            }
        }
        $revs = [];
        foreach ($revRows as $r) {
            if ($r['project_id'] === $pid) {
                $revs[] = [
                    'id' => $r['id'],
                    'title' => $r['title'],
                    'date' => $r['logged_date'],
                    'status' => $r['status'],
                ];
            }
        }
        $projects[] = [
            'id' => $pid,
            'name' => $p['name'],
            'location' => $p['location'],
            'phase' => $p['phase'],
            'progress' => (int)$p['progress'],
            'documents' => $docs,
            'phases' => $phases,
            'revisions' => $revs,
        ];
    }

    jsonOut(['projects' => $projects]);
}

if ($action === 'create_project' && $method === 'POST') {
    $name = trim((string)($body['name'] ?? ''));
    $location = trim((string)($body['location'] ?? ''));
    $phase = trim((string)($body['phase'] ?? ''));
    $progress = max(0, min(100, (int)($body['progress'] ?? 0)));
    $phasesRaw = (string)($body['phasesRaw'] ?? '');

    if ($name === '' || $location === '' || $phase === '') {
        jsonOut(['error' => 'Project name, location, and phase are required.'], 400);
    }

    $id = 'proj-' . round(microtime(true) * 1000);
    $phases = parsePhasesText($phasesRaw);
    if (count($phases) === 0) {
        $phases = [[
            'id' => 'ph-' . round(microtime(true) * 1000),
            'name' => 'Site Visit & Surveying',
            'date' => 'TBD',
            'status' => 'Pending',
        ]];
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('INSERT INTO projects (id, user_id, name, location, phase, progress) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$id, $userId, substr($name, 0, 160), substr($location, 0, 160), substr($phase, 0, 100), $progress]);

        $phStmt = $pdo->prepare('INSERT INTO project_phases (id, project_id, name, target_date, status, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
        foreach ($phases as $idx => $ph) {
            $phStmt->execute([$ph['id'], $id, $ph['name'], $ph['date'], $ph['status'], $idx]);
        }
        $pdo->commit();

        jsonOut([
            'project' => [
                'id' => $id,
                'name' => $name,
                'location' => $location,
                'phase' => $phase,
                'progress' => $progress,
                'documents' => [],
                'phases' => $phases,
                'revisions' => [],
            ],
        ], 201);
    } catch (Throwable $e) {
        $pdo->rollBack();
        jsonOut(['error' => 'Unable to create project.'], 500);
    }
}

if ($action === 'delete_project' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    $stmt = $pdo->prepare('DELETE FROM projects WHERE id = ? AND user_id = ?');
    $stmt->execute([$projectId, $userId]);
    jsonOut(['ok' => true]);
}

if ($action === 'create_document' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    $name = trim((string)($body['name'] ?? ''));
    if ($name === '') jsonOut(['error' => 'Document name is required.'], 400);

    $size = trim((string)($body['size'] ?? '1 KB'));
    $date = trim((string)($body['date'] ?? 'Today'));
    $status = in_array(($body['status'] ?? ''), ['Pending', 'In Review', 'Approved'], true) ? $body['status'] : 'In Review';
    $isLatest = !empty($body['isLatest']) ? 1 : 0;
    $id = 'doc-' . round(microtime(true) * 1000) . '-' . bin2hex(random_bytes(2));

    $stmt = $pdo->prepare('INSERT INTO project_documents (id, project_id, name, size, uploaded_date, status, is_latest) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$id, $projectId, substr($name, 0, 255), substr($size, 0, 32), substr($date, 0, 40), $status, $isLatest]);

    jsonOut(['document' => ['id' => $id, 'name' => $name, 'size' => $size, 'date' => $date, 'status' => $status, 'isLatest' => (bool)$isLatest]], 201);
}

if ($action === 'update_document' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    $docId = trim((string)($body['docId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    if (isset($body['status'])) {
        if (!in_array($body['status'], ['Pending', 'In Review', 'Approved'], true)) {
            jsonOut(['error' => 'Invalid status.'], 400);
        }
        $stmt = $pdo->prepare('UPDATE project_documents SET status = ? WHERE id = ? AND project_id = ?');
        $stmt->execute([$body['status'], $docId, $projectId]);
    }
    if (isset($body['isLatest'])) {
        $stmt = $pdo->prepare('UPDATE project_documents SET is_latest = ? WHERE id = ? AND project_id = ?');
        $stmt->execute([$body['isLatest'] ? 1 : 0, $docId, $projectId]);
    }
    jsonOut(['ok' => true]);
}

if ($action === 'delete_document' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    $docId = trim((string)($body['docId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    $stmt = $pdo->prepare('DELETE FROM project_documents WHERE id = ? AND project_id = ?');
    $stmt->execute([$docId, $projectId]);
    jsonOut(['ok' => true]);
}

if ($action === 'create_phase' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    $name = trim((string)($body['name'] ?? ''));
    if ($name === '') jsonOut(['error' => 'Phase name is required.'], 400);
    $date = trim((string)($body['date'] ?? 'TBD')) ?: 'TBD';
    $status = in_array(($body['status'] ?? ''), ['Pending', 'Active', 'Done'], true) ? $body['status'] : 'Pending';
    $id = 'ph-' . round(microtime(true) * 1000);

    $stmt = $pdo->prepare('INSERT INTO project_phases (id, project_id, name, target_date, status, sort_order) VALUES (?, ?, ?, ?, ?, 99)');
    $stmt->execute([$id, $projectId, substr($name, 0, 200), substr($date, 0, 64), $status]);

    jsonOut(['phase' => ['id' => $id, 'name' => $name, 'date' => $date, 'status' => $status]], 201);
}

if ($action === 'update_phase' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    $phaseId = trim((string)($body['phaseId'] ?? ''));
    $status = (string)($body['status'] ?? '');
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    if (!in_array($status, ['Pending', 'Active', 'Done'], true)) {
        jsonOut(['error' => 'Invalid status.'], 400);
    }
    $stmt = $pdo->prepare('UPDATE project_phases SET status = ? WHERE id = ? AND project_id = ?');
    $stmt->execute([$status, $phaseId, $projectId]);
    jsonOut(['ok' => true]);
}

if ($action === 'delete_phase' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    $phaseId = trim((string)($body['phaseId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    $stmt = $pdo->prepare('DELETE FROM project_phases WHERE id = ? AND project_id = ?');
    $stmt->execute([$phaseId, $projectId]);
    jsonOut(['ok' => true]);
}

if ($action === 'create_revision' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    $title = trim((string)($body['title'] ?? ''));
    if ($title === '') jsonOut(['error' => 'Change request description is required.'], 400);
    $date = trim((string)($body['date'] ?? 'TBD')) ?: 'TBD';
    $status = in_array(($body['status'] ?? ''), ['Pending', 'In Review', 'Approved'], true) ? $body['status'] : 'Pending';
    $id = 'rev-' . round(microtime(true) * 1000);

    $stmt = $pdo->prepare('INSERT INTO project_revisions (id, project_id, title, logged_date, status) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$id, $projectId, substr($title, 0, 255), substr($date, 0, 64), $status]);

    jsonOut(['revision' => ['id' => $id, 'title' => $title, 'date' => $date, 'status' => $status]], 201);
}

if ($action === 'update_revision' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    $revisionId = trim((string)($body['revisionId'] ?? ''));
    $status = (string)($body['status'] ?? '');
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    if (!in_array($status, ['Pending', 'In Review', 'Approved'], true)) {
        jsonOut(['error' => 'Invalid status.'], 400);
    }
    $stmt = $pdo->prepare('UPDATE project_revisions SET status = ? WHERE id = ? AND project_id = ?');
    $stmt->execute([$status, $revisionId, $projectId]);
    jsonOut(['ok' => true]);
}

if ($action === 'delete_revision' && $method === 'POST') {
    $projectId = trim((string)($body['projectId'] ?? ''));
    $revisionId = trim((string)($body['revisionId'] ?? ''));
    if (!verifyProjectOwner($pdo, $projectId, $userId)) {
        jsonOut(['error' => 'Project not found.'], 404);
    }
    $stmt = $pdo->prepare('DELETE FROM project_revisions WHERE id = ? AND project_id = ?');
    $stmt->execute([$revisionId, $projectId]);
    jsonOut(['ok' => true]);
}

jsonOut(['error' => 'Unknown API action'], 404);
