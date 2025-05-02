<?php

namespace App\Services;

use Intervention\Image\ImageManager;
use Illuminate\Http\UploadedFile;
use Intervention\Image\Drivers\Gd\Driver;

class ImageService
{
    public function uploadAndConvertToWebp(
        UploadedFile $file,
        string $folder = 'users/images',
        int $width = 300,
        int $height = 300,
        int $quality = 90
    ): string {
        $filename = time().'.webp';
        $manager  = new ImageManager(new Driver());

        $manager->read($file)             // ← use read() instead of make()
                ->resize($width, $height)
                ->toWebp($quality)       // you can also use ->toWebp() shorthand
                ->save(storage_path('app/public/'.$folder.'/'.$filename));

        return $folder.'/'.$filename;
    }

    public function deleteOldImage(string $path): void
    {
        $full = storage_path('app/public/'.$path);
        if (file_exists($full)) {
            unlink($full);
        }
    }
}
