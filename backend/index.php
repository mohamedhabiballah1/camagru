<?php
require_once __DIR__ . '/config/setup.php';

setCorsHeaders();

$method = $_SERVER['REQUEST_METHOD'];
$uri    = strtok($_SERVER['REQUEST_URI'] ?? '/', '?');

/* OPTIONS preflight — return immediately after CORS headers */
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* Read JSON body for non-multipart requests */
$raw  = file_get_contents('php://input');
$body = (array)(json_decode($raw, true) ?? []);

/* Load controllers */
require_once ROOT_PATH . '/controllers/AuthController.php';
require_once ROOT_PATH . '/controllers/ImageController.php';
require_once ROOT_PATH . '/controllers/UserController.php';
require_once ROOT_PATH . '/controllers/StickerController.php';

/* ── Dynamic routes (specific patterns before generic :id) ─────────────── */

/* GET /api/images/mine — must come before /api/images/:id */
if ($uri === '/api/images/mine' && $method === 'GET') {
    $user = requireAuth();
    ImageController::getMyImages($user);
    exit;
}

/* GET /api/images/:id/liked */
if (preg_match('#^/api/images/(\d+)/liked$#', $uri, $m) && $method === 'GET') {
    $user = requireAuth();
    ImageController::checkLiked($m[1], $user);
    exit;
}

/* POST /api/images/:id/like */
if (preg_match('#^/api/images/(\d+)/like$#', $uri, $m) && $method === 'POST') {
    $user = requireAuth();
    ImageController::toggleLike($m[1], $user);
    exit;
}

/* GET|POST /api/images/:id/comments */
if (preg_match('#^/api/images/(\d+)/comments$#', $uri, $m)) {
    if ($method === 'GET') {
        ImageController::getComments($m[1]);
    } elseif ($method === 'POST') {
        $user = requireAuth();
        ImageController::addComment($m[1], $user, $body);
    } else {
        Response::json(['message' => 'Method not allowed.'], 405);
    }
    exit;
}

/* POST /api/images/:id/comment (singular alias) */
if (preg_match('#^/api/images/(\d+)/comment$#', $uri, $m) && $method === 'POST') {
    $user = requireAuth();
    ImageController::addComment($m[1], $user, $body);
    exit;
}

/* DELETE /api/images/:id */
if (preg_match('#^/api/images/(\d+)$#', $uri, $m) && $method === 'DELETE') {
    $user = requireAuth();
    ImageController::deleteImage($m[1], $user);
    exit;
}

/* ── Static route table ────────────────────────────────────────────────── */
switch ("$method $uri") {

    /* Auth */
    case 'POST /api/auth/register':
        AuthController::register($body);
        break;

    case 'POST /api/auth/login':
        AuthController::login($body);
        break;

    case 'POST /api/auth/check-username':
        AuthController::checkUsername($body);
        break;

    case 'POST /api/auth/check-email':
        AuthController::checkEmail($body);
        break;

    case 'GET /api/auth/verify':
        AuthController::verifyEmail();
        break;

    case 'POST /api/auth/forgot-password':
        AuthController::forgotPassword($body);
        break;

    case 'POST /api/auth/reset-password':
        AuthController::resetPassword($body);
        break;

    /* Images */
    case 'GET /api/images':
        ImageController::getImages();
        break;

    case 'POST /api/images':
        $user = requireAuth();
        ImageController::createImage($user);
        break;

    /* User */
    case 'GET /api/user/profile':
        $user = requireAuth();
        UserController::getProfile($user);
        break;

    case 'PUT /api/user/update':
        $user = requireAuth();
        UserController::updateUser($user, $body);
        break;

    case 'POST /api/user/change-password':
        $user = requireAuth();
        UserController::changePassword($user, $body);
        break;

    case 'PUT /api/user/preferences':
        $user = requireAuth();
        UserController::updatePreferences($user, $body);
        break;

    /* Stickers */
    case 'GET /api/stickers':
        StickerController::getStickers();
        break;

    default:
        Response::json(['message' => 'Not found.'], 404);
        break;
}
