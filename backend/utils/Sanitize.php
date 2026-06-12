<?php
class Sanitize {

    public static function string($val) {
        return htmlspecialchars(strip_tags(trim((string)$val)), ENT_QUOTES, 'UTF-8');
    }

    public static function int($val) {
        return (int)$val;
    }

    public static function email($val) {
        return filter_var(trim((string)$val), FILTER_SANITIZE_EMAIL);
    }
}
