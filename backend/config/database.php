<?php
function getDB() {
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $host = getenv('DB_HOST')     ?: 'db';
    $port = getenv('DB_PORT')     ?: '5432';
    $name = getenv('DB_NAME')     ?: 'camagru';
    $user = getenv('DB_USER')     ?: 'camagru_user';
    $pass = getenv('DB_PASSWORD') ?: 'camagru_pass';

    $dsn = "pgsql:host=$host;port=$port;dbname=$name";

    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    return $pdo;
}
