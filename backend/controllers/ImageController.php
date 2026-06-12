<?php
class ImageController {

    /* ── GET /api/images?page=N ──────────────────────────────── */
    public static function getImages() {
        $page   = max(1, (int)($_GET['page'] ?? 1));
        $limit  = 5;
        $offset = ($page - 1) * $limit;

        $db   = getDB();
        $stmt = $db->prepare(
            'SELECT images.id, images.image_url, images.created_at, users.username,
                    COUNT(DISTINCT likes.id)    AS likes_count,
                    COUNT(DISTINCT comments.id) AS comments_count
             FROM images
             JOIN users    ON users.id    = images.user_id
             LEFT JOIN likes    ON likes.image_id    = images.id
             LEFT JOIN comments ON comments.image_id = images.id
             GROUP BY images.id, images.image_url, images.created_at, users.username
             ORDER BY images.created_at DESC
             LIMIT ? OFFSET ?'
        );
        $stmt->execute([$limit, $offset]);
        $images = $stmt->fetchAll();

        $total = (int)$db->query('SELECT COUNT(*) AS cnt FROM images')->fetch()['cnt'];

        foreach ($images as &$img) {
            $img['likes_count']    = (int)$img['likes_count'];
            $img['comments_count'] = (int)$img['comments_count'];
        }
        unset($img);

        Response::json(['page' => $page, 'total' => $total, 'images' => $images]);
    }

    /* ── GET /api/images/mine ────────────────────────────────── */
    public static function getMyImages($user) {
        $db   = getDB();
        $stmt = $db->prepare(
            'SELECT id, image_url, created_at FROM images WHERE user_id = ? ORDER BY created_at DESC'
        );
        $stmt->execute([(int)$user['id']]);
        Response::json(['images' => $stmt->fetchAll()]);
    }

    /* ── POST /api/images ────────────────────────────────────── */
    public static function createImage($user) {
        if (empty($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
            $code = empty($_FILES['photo']) ? 'missing' : $_FILES['photo']['error'];
            Response::json(['message' => "No image file provided. (err: $code)"], 400);
        }

        $file = $_FILES['photo'];

        if ($file['size'] > MAX_FILE_SIZE) {
            Response::json(['message' => 'File too large. Maximum 5 MB.'], 400);
        }

        /* Validate MIME type from file content, not client header */
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime  = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!in_array($mime, ALLOWED_MIME_TYPES, true)) {
            Response::json(['message' => 'Invalid file type. Only JPEG, PNG, GIF and WebP are allowed.'], 400);
        }

        /* Load source image using the validated MIME type */
        switch ($mime) {
            case 'image/jpeg': $src = @imagecreatefromjpeg($file['tmp_name']); break;
            case 'image/png':  $src = @imagecreatefrompng($file['tmp_name']);  break;
            case 'image/gif':  $src = @imagecreatefromgif($file['tmp_name']);  break;
            case 'image/webp': $src = @imagecreatefromwebp($file['tmp_name']); break;
            default:           $src = false;
        }

        if (!$src) {
            Response::json(['message' => 'Could not process image.'], 400);
        }

        /* Center-crop and resize to 512×512 on a white canvas */
        $sw   = imagesx($src);
        $sh   = imagesy($src);
        $size = min($sw, $sh);
        $sx   = intdiv($sw - $size, 2);
        $sy   = intdiv($sh - $size, 2);

        $base  = imagecreatetruecolor(512, 512);
        $white = imagecolorallocate($base, 255, 255, 255);
        imagefill($base, 0, 0, $white);

        imagecopyresampled($base, $src, 0, 0, $sx, $sy, 512, 512, $size, $size);
        imagedestroy($src);

        /* Composite each selected sticker */
        $rawIds   = isset($_POST['sticker_ids']) ? (array)$_POST['sticker_ids'] : [];
        $validIds = [];

        foreach ($rawIds as $rawId) {
            /* Sanitize to prevent path traversal */
            $cleanId = preg_replace('/[^a-zA-Z0-9_-]/', '', basename((string)$rawId));
            if (!$cleanId) continue;

            $stickerPath = STICKERS_PATH . $cleanId . '.png';
            if (!file_exists($stickerPath)) continue;

            $sticker = @imagecreatefrompng($stickerPath);
            if (!$sticker) continue;

            $stickerW = imagesx($sticker);
            $stickerH = imagesy($sticker);

            /* Scale sticker to 512×512 on a transparent canvas */
            $scaled = imagecreatetruecolor(512, 512);
            imagealphablending($scaled, false);
            imagesavealpha($scaled, true);
            $transparent = imagecolorallocatealpha($scaled, 0, 0, 0, 127);
            imagefill($scaled, 0, 0, $transparent);
            imagecopyresampled($scaled, $sticker, 0, 0, 0, 0, 512, 512, $stickerW, $stickerH);
            imagedestroy($sticker);

            /* Blend sticker onto base using alpha compositing */
            imagealphablending($base, true);
            imagecopy($base, $scaled, 0, 0, 0, 0, 512, 512);
            imagedestroy($scaled);

            $validIds[] = $cleanId;
        }

        /* Ensure uploads directory exists */
        if (!is_dir(UPLOADS_PATH)) {
            mkdir(UPLOADS_PATH, 0755, true);
        }

        $filename = bin2hex(random_bytes(16)) . '.jpg';
        $savePath = UPLOADS_PATH . $filename;

        if (!imagejpeg($base, $savePath, 90)) {
            imagedestroy($base);
            Response::json(['message' => 'Failed to save image.'], 500);
        }
        imagedestroy($base);

        $imageUrl   = '/uploads/' . $filename;
        $stickerStr = $validIds ? implode(',', $validIds) : null;

        $db   = getDB();
        $stmt = $db->prepare(
            'INSERT INTO images (user_id, image_url, sticker_id)
             VALUES (?, ?, ?) RETURNING id, image_url, created_at'
        );
        $stmt->execute([(int)$user['id'], $imageUrl, $stickerStr]);
        $image = $stmt->fetch();

        Response::json(['image' => $image], 201);
    }

    /* ── DELETE /api/images/:id ──────────────────────────────── */
    public static function deleteImage($imageId, $user) {
        $db   = getDB();
        $stmt = $db->prepare('SELECT * FROM images WHERE id = ? AND user_id = ?');
        $stmt->execute([(int)$imageId, (int)$user['id']]);
        $image = $stmt->fetch();

        if (!$image) {
            Response::json(['message' => 'Image not found or not yours.'], 404);
        }

        $filePath = UPLOADS_PATH . basename($image['image_url']);
        if (file_exists($filePath)) {
            unlink($filePath);
        }

        $stmt = $db->prepare('DELETE FROM images WHERE id = ?');
        $stmt->execute([(int)$imageId]);

        Response::json(['message' => 'Image deleted.']);
    }

    /* ── POST /api/images/:id/like ───────────────────────────── */
    public static function toggleLike($imageId, $user) {
        $db   = getDB();
        $stmt = $db->prepare('SELECT id FROM likes WHERE user_id = ? AND image_id = ?');
        $stmt->execute([(int)$user['id'], (int)$imageId]);

        if ($stmt->fetch()) {
            $stmt = $db->prepare('DELETE FROM likes WHERE user_id = ? AND image_id = ?');
            $stmt->execute([(int)$user['id'], (int)$imageId]);
            Response::json(['liked' => false]);
        }

        $stmt = $db->prepare('INSERT INTO likes (user_id, image_id) VALUES (?, ?)');
        $stmt->execute([(int)$user['id'], (int)$imageId]);
        Response::json(['liked' => true]);
    }

    /* ── GET /api/images/:id/liked ───────────────────────────── */
    public static function checkLiked($imageId, $user) {
        $db   = getDB();
        $stmt = $db->prepare('SELECT id FROM likes WHERE user_id = ? AND image_id = ?');
        $stmt->execute([(int)$user['id'], (int)$imageId]);
        Response::json(['liked' => $stmt->fetch() !== false]);
    }

    /* ── GET /api/images/:id/comments ───────────────────────── */
    public static function getComments($imageId) {
        $db   = getDB();
        $stmt = $db->prepare(
            'SELECT comments.id, comments.content, comments.created_at, users.username
             FROM comments
             JOIN users ON users.id = comments.user_id
             WHERE comments.image_id = ?
             ORDER BY comments.created_at ASC'
        );
        $stmt->execute([(int)$imageId]);
        Response::json(['comments' => $stmt->fetchAll()]);
    }

    /* ── POST /api/images/:id/comment ───────────────────────── */
    public static function addComment($imageId, $user, $body) {
        $content = trim($body['content'] ?? '');

        if (!$content) {
            Response::json(['message' => 'Comment cannot be empty.'], 400);
        }
        if (strlen($content) > 500) {
            Response::json(['message' => 'Comment too long (max 500 chars).'], 400);
        }

        $db   = getDB();
        $stmt = $db->prepare(
            'INSERT INTO comments (user_id, image_id, content)
             VALUES (?, ?, ?) RETURNING id, content, created_at'
        );
        $stmt->execute([(int)$user['id'], (int)$imageId, $content]);
        $comment = $stmt->fetch();

        /* Attach commenter username */
        $stmt = $db->prepare('SELECT username FROM users WHERE id = ?');
        $stmt->execute([(int)$user['id']]);
        $username = $stmt->fetch()['username'] ?? 'Unknown';

        /* Email notification to the image owner (fire-and-forget, never fatal) */
        try {
            $stmt = $db->prepare(
                'SELECT users.email, users.email_notifications, users.username
                 FROM images
                 JOIN users ON users.id = images.user_id
                 WHERE images.id = ?'
            );
            $stmt->execute([(int)$imageId]);
            $owner = $stmt->fetch();

            if ($owner && toBool($owner['email_notifications']) && $owner['email'] !== $user['email']) {
                $escaped = htmlspecialchars($content, ENT_QUOTES, 'UTF-8');
                Mailer::send(
                    $owner['email'],
                    'New comment on your Camagru photo',
                    '<p>Hi ' . htmlspecialchars($owner['username'], ENT_QUOTES, 'UTF-8') . ',</p>'
                    . '<p><strong>' . htmlspecialchars($username, ENT_QUOTES, 'UTF-8') . '</strong> commented on your photo:</p>'
                    . '<blockquote>' . $escaped . '</blockquote>'
                    . '<p><a href="' . FRONTEND_URL . '">View it on Camagru</a></p>'
                );
            }
        } catch (Exception $e) {
            error_log('Notification error: ' . $e->getMessage());
        }

        $comment['username'] = $username;
        Response::json(['comment' => $comment], 201);
    }
}
