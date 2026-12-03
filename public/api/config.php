<?php
// grabs db info from .env or uses default xampp settings

function loadEnvFile($path) {
    if (!@is_readable($path)) return;
    $lines = @file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) return;
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || strpos($trimmed, '#') === 0) continue;
        $eqPos = strpos($trimmed, '=');
        if ($eqPos === false) continue;
        $key = trim(substr($trimmed, 0, $eqPos));
        $val = trim(substr($trimmed, $eqPos + 1));
        $val = trim($val, "\"'");
        if ($key !== '' && getenv($key) === false) {
            putenv("$key=$val");
            $_ENV[$key] = $val;
        }
    }
}

loadEnvFile(__DIR__ . '/../.env');
loadEnvFile(__DIR__ . '/.env');

$DB_HOST = getenv('MYSQL_HOST') ?: 'localhost';
$DB_PORT = getenv('MYSQL_PORT') ?: '3306';
$DB_NAME = getenv('MYSQL_DATABASE') ?: 'arch_flow';
$DB_USER = getenv('MYSQL_USER') ?: 'root';
$DB_PASS = getenv('MYSQL_PASSWORD') !== false ? getenv('MYSQL_PASSWORD') : '';

// gets or makes a secret key for login tokens
function getSessionSecret() {
    global $DB_HOST, $DB_NAME, $DB_USER, $DB_PASS;
    $envSecret = getenv('SESSION_SECRET');
    if ($envSecret && strlen($envSecret) >= 16) {
        return $envSecret;
    }

    $localKeyFile = __DIR__ . '/.session_secret.php';
    if (@is_readable($localKeyFile)) {
        $loaded = @include $localKeyFile;
        if (is_string($loaded) && strlen($loaded) >= 32) {
            return $loaded;
        }
    }

    $generated = bin2hex(random_bytes(32));
    $phpContent = "<?php return '" . $generated . "';\n";
    if (@file_put_contents($localKeyFile, $phpContent, LOCK_EX) !== false) {
        return $generated;
    }

    $tmpDir = @sys_get_temp_dir();
    if ($tmpDir) {
        $tmpKeyFile = rtrim($tmpDir, '/\\') . '/archflow_' . md5(__DIR__) . '.key';
        if (@is_readable($tmpKeyFile)) {
            $saved = trim((string)@file_get_contents($tmpKeyFile));
            if (strlen($saved) >= 32) return $saved;
        }
        if (@file_put_contents($tmpKeyFile, $generated, LOCK_EX) !== false) {
            return $generated;
        }
    }

    return hash_hmac('sha256', __FILE__ . '|' . $DB_HOST . '|' . $DB_NAME . '|' . $DB_USER, $DB_PASS !== '' ? $DB_PASS : php_uname('n'));
}

function getMysqlPdo() {
    global $DB_HOST, $DB_PORT, $DB_NAME, $DB_USER, $DB_PASS;
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $dsn = "mysql:host={$DB_HOST};port={$DB_PORT};dbname={$DB_NAME};charset=utf8mb4";
    $pdo = new PDO($dsn, $DB_USER, $DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}
