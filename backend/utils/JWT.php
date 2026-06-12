<?php
class JWT {

    private static function b64encode($data) {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function b64decode($data) {
        $padded = $data . str_repeat('=', (4 - strlen($data) % 4) % 4);
        return base64_decode(strtr($padded, '-_', '+/'));
    }

    public static function sign($payload) {
        $header = self::b64encode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));

        $payload['iat'] = time();
        $payload['exp'] = time() + 86400; // 24 hours

        $body = self::b64encode(json_encode($payload));
        $sig  = self::b64encode(hash_hmac('sha256', "$header.$body", JWT_SECRET, true));

        return "$header.$body.$sig";
    }

    public static function verify($token) {
        $parts = explode('.', $token);
        if (count($parts) !== 3) return null;

        [$headerB64, $bodyB64, $sigB64] = $parts;

        $expected = self::b64encode(hash_hmac('sha256', "$headerB64.$bodyB64", JWT_SECRET, true));
        if (!hash_equals($expected, $sigB64)) return null;

        $payload = json_decode(self::b64decode($bodyB64), true);
        if (!$payload || !isset($payload['exp']) || $payload['exp'] < time()) return null;

        return $payload;
    }
}
