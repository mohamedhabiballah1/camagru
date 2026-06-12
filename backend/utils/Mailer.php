<?php
class Mailer {

    private static function readResponse($socket) {
        $response = '';
        while (!feof($socket)) {
            $line = fgets($socket, 512);
            if ($line === false) break;
            $response .= $line;
            /* Last line of a multi-line response has a space after the code */
            if (strlen($line) >= 4 && $line[3] === ' ') break;
        }
        return $response;
    }

    public static function send($to, $subject, $htmlBody) {
        $host = getenv('SMTP_HOST') ?: 'smtp.gmail.com';
        $port = (int)(getenv('SMTP_PORT') ?: 587);
        $user = getenv('SMTP_USER') ?: '';
        /* Strip spaces from app password (e.g. "xorb rpkm mrir uuxa" → "xorbrpkmmriruuxa") */
        $pass = str_replace(' ', '', getenv('SMTP_PASS') ?: '');
        $from = getenv('SMTP_FROM') ?: $user;

        $socket = @fsockopen($host, $port, $errno, $errstr, 15);
        if (!$socket) {
            error_log("Mailer: Cannot connect to $host:$port — $errstr ($errno)");
            return false;
        }

        stream_set_timeout($socket, 15);

        self::readResponse($socket); /* 220 greeting */

        fwrite($socket, "EHLO camagru.local\r\n");
        self::readResponse($socket);

        fwrite($socket, "STARTTLS\r\n");
        self::readResponse($socket);

        if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            error_log('Mailer: TLS handshake failed');
            fclose($socket);
            return false;
        }

        fwrite($socket, "EHLO camagru.local\r\n");
        self::readResponse($socket);

        fwrite($socket, "AUTH LOGIN\r\n");
        self::readResponse($socket);

        fwrite($socket, base64_encode($user) . "\r\n");
        self::readResponse($socket);

        fwrite($socket, base64_encode($pass) . "\r\n");
        $authResp = self::readResponse($socket);

        if (strpos($authResp, '235') !== 0) {
            error_log('Mailer: AUTH failed — ' . trim($authResp));
            fclose($socket);
            return false;
        }

        fwrite($socket, "MAIL FROM:<$from>\r\n");
        self::readResponse($socket);

        fwrite($socket, "RCPT TO:<$to>\r\n");
        self::readResponse($socket);

        fwrite($socket, "DATA\r\n");
        self::readResponse($socket);

        $headers = "From: Camagru <$from>\r\n"
                 . "To: $to\r\n"
                 . "Subject: $subject\r\n"
                 . "MIME-Version: 1.0\r\n"
                 . "Content-Type: text/html; charset=UTF-8\r\n"
                 . "\r\n";

        fwrite($socket, $headers . $htmlBody . "\r\n.\r\n");
        self::readResponse($socket);

        fwrite($socket, "QUIT\r\n");
        fclose($socket);

        return true;
    }
}
