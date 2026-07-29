<?php
class UserController {

    /* ── GET /api/user/profile ─────────────────────────────── */
    public static function getProfile($user) {
        $db   = getDB();
        $stmt = $db->prepare(
            'SELECT id, username, email, email_notifications FROM users WHERE id = ?'
        );
        $stmt->execute([(int)$user['id']]);
        $row = $stmt->fetch();

        if (!$row) {
            Response::json(['message' => 'User not found.'], 404);
        }

        $row['email_notifications'] = toBool($row['email_notifications']);
        Response::json(['user' => $row]);
    }

    /* ── PUT /api/user/update ──────────────────────────────── */
    public static function updateUser($user, $body) {
        Response::json(['message' => 'Profile editing is disabled in this demo — accounts are shared with other visitors.'], 403);

        $username = trim($body['username'] ?? '');
        $email    = trim($body['email']    ?? '');

        if (!$username || !$email) {
            Response::json(['message' => 'All fields required.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare(
            'SELECT id FROM users WHERE (username = ? OR email = ?) AND id <> ?'
        );
        $stmt->execute([$username, $email, (int)$user['id']]);

        if ($stmt->fetch()) {
            Response::json(['message' => 'Username or email already taken.'], 400);
        }

        $stmt = $db->prepare(
            'UPDATE users SET username = ?, email = ? WHERE id = ?
             RETURNING id, username, email'
        );
        $stmt->execute([$username, $email, (int)$user['id']]);
        $updated = $stmt->fetch();

        Response::json(['message' => 'Updated successfully', 'user' => $updated]);
    }

    /* ── POST /api/user/change-password ───────────────────── */
    public static function changePassword($user, $body) {
        Response::json(['message' => 'Password changes are disabled in this demo — accounts are shared with other visitors.'], 403);

        $currentPassword = $body['currentPassword'] ?? '';
        $newPassword     = $body['newPassword']     ?? '';

        if (!$currentPassword || !$newPassword) {
            Response::json(['message' => 'All fields required.'], 400);
        }

        if (!preg_match('/^(?=.{8,})(?=.*[A-Z])(?=.*\d)/', $newPassword)) {
            Response::json(['message' => 'New password must be at least 8 chars, include 1 uppercase and 1 number.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare('SELECT password FROM users WHERE id = ?');
        $stmt->execute([(int)$user['id']]);
        $row  = $stmt->fetch();

        if (!$row || !password_verify($currentPassword, $row['password'])) {
            Response::json(['message' => 'Current password is incorrect.'], 400);
        }

        $hashed = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 10]);
        $stmt   = $db->prepare('UPDATE users SET password = ? WHERE id = ?');
        $stmt->execute([$hashed, (int)$user['id']]);

        Response::json(['message' => 'Password updated successfully.']);
    }

    /* ── PUT /api/user/preferences ────────────────────────── */
    public static function updatePreferences($user, $body) {
        $val = $body['email_notifications'] ?? null;

        if (!is_bool($val)) {
            Response::json(['message' => 'email_notifications must be a boolean.'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare('UPDATE users SET email_notifications = ? WHERE id = ?');
        $stmt->bindValue(1, $val, PDO::PARAM_BOOL);
        $stmt->bindValue(2, (int)$user['id'], PDO::PARAM_INT);
        $stmt->execute();

        Response::json(['message' => 'Preferences saved.', 'email_notifications' => $val]);
    }
}
