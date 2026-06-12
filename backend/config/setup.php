<?php
session_start();

define('ROOT_PATH',    dirname(__DIR__));
define('UPLOADS_PATH', ROOT_PATH . '/uploads/');
define('STICKERS_PATH', ROOT_PATH . '/stickers/');
define('FRONTEND_URL', getenv('FRONTEND_URL') ?: 'http://localhost:8080');
define('JWT_SECRET',   getenv('JWT_SECRET')   ?: 'changeme');
define('MAX_FILE_SIZE', 5 * 1024 * 1024);
define('ALLOWED_MIME_TYPES', ['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors',     '1');

require_once ROOT_PATH . '/config/database.php';
require_once ROOT_PATH . '/utils/Response.php';
require_once ROOT_PATH . '/utils/JWT.php';
require_once ROOT_PATH . '/utils/Sanitize.php';
require_once ROOT_PATH . '/utils/Mailer.php';
require_once ROOT_PATH . '/middleware/cors.php';
require_once ROOT_PATH . '/middleware/auth.php';

/* Convert PostgreSQL boolean strings ('t'/'f') to PHP booleans safely. */
function toBool($v) {
    if ($v === true  || $v === 1)    return true;
    if ($v === false || $v === 0)    return false;
    $s = strtolower((string)$v);
    return ($s === 't' || $s === 'true' || $s === '1' || $s === 'on' || $s === 'yes');
}
