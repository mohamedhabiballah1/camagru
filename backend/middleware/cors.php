<?php
function setCorsHeaders() {
    $allowed = getenv('FRONTEND_URL') ?: 'http://localhost:8080';
    $origin  = $_SERVER['HTTP_ORIGIN'] ?? '';

    header('Access-Control-Allow-Origin: ' . ($origin === $allowed ? $origin : $allowed));
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Max-Age: 86400');
}
