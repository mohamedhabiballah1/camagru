<?php
class AuthController {

    /* ── POST /api/auth/register ─────────────────────────────── */
    public static function register($body) {
        Response::json(['message' => 'Registration is disabled in this demo. Please use one of the provided test accounts.'], 403);

        $email    = trim($body['email']    ?? '');
        $username = trim($body['username'] ?? '');
        $password = $body['password']      ?? '';

        if (!$email || !$username || !$password) {
            Response::json(['message' => 'All fields are required.'], 400);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::json(['message' => 'Invalid email address.'], 400);
        }

        if (!preg_match('/^(?=.{8,})(?=.*[A-Z])(?=.*\d)/', $password)) {
            Response::json(['message' => 'Password must be at least 8 chars, include 1 uppercase letter and 1 number.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare('SELECT email, username FROM users WHERE email = ? OR username = ?');
        $stmt->execute([$email, $username]);
        $existing = $stmt->fetch();

        if ($existing) {
            if ($existing['email'] === $email && $existing['username'] === $username) {
                $msg = 'Email and username already exist.';
            } elseif ($existing['email'] === $email) {
                $msg = 'Email already exists.';
            } else {
                $msg = 'Username already exists.';
            }
            Response::json(['message' => $msg], 400);
        }

        $hashedPassword    = password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);
        $verificationToken = bin2hex(random_bytes(32));

        $stmt = $db->prepare(
            'INSERT INTO users (email, username, password, verification_token) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([$email, $username, $hashedPassword, $verificationToken]);

        $verifyLink = FRONTEND_URL . '/verify.html?token=' . $verificationToken;

        Mailer::send(
            $email,
            'Verify your Camagru account',
            '<h2>Welcome to Camagru!</h2>'
            . '<p>Please verify your email to activate your account:</p>'
            . '<a href="' . htmlspecialchars($verifyLink, ENT_QUOTES, 'UTF-8') . '">Verify my account</a>'
        );

        Response::json(
            ['message' => 'Registered successfully. Please check your email to verify your account.'],
            201
        );
    }

    /* ── POST /api/auth/login ────────────────────────────────── */
    public static function login($body) {
        $username = trim($body['username'] ?? '');
        $password = $body['password']      ?? '';

        if (!$username || !$password) {
            Response::json(['message' => 'All fields required.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare('SELECT * FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password'])) {
            Response::json(['message' => 'Invalid credentials.'], 400);
        }

        if (!toBool($user['verified'])) {
            Response::json(['message' => 'Please verify your email before logging in.'], 403);
        }

        $token = JWT::sign([
            'id'       => (int)$user['id'],
            'email'    => $user['email'],
            'username' => $user['username'],
        ]);

        Response::json([
            'message' => 'Login successful',
            'data'    => [
                'id'                  => (int)$user['id'],
                'email'               => $user['email'],
                'username'            => $user['username'],
                'email_notifications' => toBool($user['email_notifications']),
            ],
            'token' => $token,
        ]);
    }

    /* ── POST /api/auth/check-username ───────────────────────── */
    public static function checkUsername($body) {
        $username = trim($body['username'] ?? '');
        if (!$username) {
            Response::json(['message' => 'Username is required.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare('SELECT id, username FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $row  = $stmt->fetch();

        if (!$row) {
            Response::json(['message' => 'Username not found.'], 404);
        }

        Response::json(['message' => 'Username exists.', 'data' => $row]);
    }

    /* ── POST /api/auth/check-email ──────────────────────────── */
    public static function checkEmail($body) {
        $email = trim($body['email'] ?? '');
        if (!$email) {
            Response::json(['message' => 'Email is required.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare('SELECT id, email FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $row  = $stmt->fetch();

        if (!$row) {
            Response::json(['message' => 'Email not found.'], 404);
        }

        Response::json(['message' => 'Email exists.', 'data' => $row]);
    }

    /* ── GET /api/auth/verify?token= ─────────────────────────── */
    public static function verifyEmail() {
        Response::json(['message' => 'Registration is disabled in this demo.'], 403);

        $token = $_GET['token'] ?? '';
        if (!$token) {
            Response::json(['message' => 'Verification token missing.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare(
            'UPDATE users SET verified = TRUE, verification_token = NULL
             WHERE verification_token = ? RETURNING id'
        );
        $stmt->execute([$token]);
        $row = $stmt->fetch();

        if (!$row) {
            Response::json(['message' => 'Invalid or expired token.'], 400);
        }

        Response::json(['message' => 'Email verified successfully.']);
    }

    /* ── POST /api/auth/forgot-password ──────────────────────── */
    public static function forgotPassword($body) {
        Response::json(['message' => 'Password reset is disabled in this demo. Use one of the provided test accounts.'], 403);

        $email = trim($body['email'] ?? '');
        if (!$email) {
            Response::json(['message' => 'Email is required.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare('SELECT id FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::json(['message' => 'Email not found.'], 404);
        }

        $resetToken   = bin2hex(random_bytes(32));
        $resetExpires = date('Y-m-d H:i:s', time() + 15 * 60);

        $stmt = $db->prepare(
            'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE email = ?'
        );
        $stmt->execute([$resetToken, $resetExpires, $email]);

        $resetLink = FRONTEND_URL . '/reset-password.html?token=' . $resetToken;

        Mailer::send(
            $email,
            'Camagru Password Reset',
            '<h2>Password Reset Request</h2>'
            . '<p>Click the link below to reset your password (expires in 15 minutes):</p>'
            . '<a href="' . htmlspecialchars($resetLink, ENT_QUOTES, 'UTF-8') . '">Reset my password</a>'
        );

        Response::json(['message' => 'Password reset email sent.']);
    }

    /* ── POST /api/auth/reset-password ───────────────────────── */
    public static function resetPassword($body) {
        Response::json(['message' => 'Password reset is disabled in this demo.'], 403);

        $token       = $body['token']       ?? '';
        $newPassword = $body['newPassword'] ?? '';

        if (!$token || !$newPassword) {
            Response::json(['message' => 'Token and new password are required.'], 400);
        }

        if (!preg_match('/^(?=.{8,})(?=.*[A-Z])(?=.*\d)/', $newPassword)) {
            Response::json(['message' => 'Password must be at least 8 chars, include 1 uppercase letter and 1 number.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare(
            'SELECT id FROM users WHERE reset_token = ? AND reset_token_expires > NOW()'
        );
        $stmt->execute([$token]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::json(['message' => 'Invalid or expired token.'], 400);
        }

        $hashed = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 10]);
        $stmt   = $db->prepare(
            'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?'
        );
        $stmt->execute([$hashed, $user['id']]);

        Response::json(['message' => 'Password reset successfully.']);
    }
}
