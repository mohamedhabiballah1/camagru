<?php
function requireAuth() {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

    /* Apache may strip the Authorization header; apache_request_headers() is a fallback */
    if (empty($header) && function_exists('apache_request_headers')) {
        $all    = apache_request_headers();
        $header = $all['Authorization'] ?? $all['authorization'] ?? '';
    }

    if (!preg_match('/^Bearer\s+(.+)$/i', $header, $m)) {
        Response::json(['message' => 'Unauthorized.'], 401);
    }

    $payload = JWT::verify($m[1]);
    if (!$payload) {
        Response::json(['message' => 'Token expired or invalid.'], 401);
    }

    return $payload;
}

function optionalAuth() {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

    if (empty($header) && function_exists('apache_request_headers')) {
        $all    = apache_request_headers();
        $header = $all['Authorization'] ?? $all['authorization'] ?? '';
    }

    if (!preg_match('/^Bearer\s+(.+)$/i', $header, $m)) {
        return null;
    }

    return JWT::verify($m[1]);
}
