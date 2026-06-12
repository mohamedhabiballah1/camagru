<?php
class StickerController {

    public static function getStickers() {
        $stickers = [];
        if (is_dir(STICKERS_PATH)) {
            $files = glob(STICKERS_PATH . '*.png') ?: [];
            foreach ($files as $file) {
                $id         = pathinfo($file, PATHINFO_FILENAME);
                $stickers[] = ['id' => $id, 'url' => '/stickers/' . $id . '.png'];
            }
        }
        Response::json(['stickers' => $stickers]);
    }
}
