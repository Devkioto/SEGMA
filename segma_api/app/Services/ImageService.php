<?php

namespace App\Services;

use Intervention\Image\ImageManager;
use Illuminate\Http\UploadedFile;
use Intervention\Image\Drivers\Gd\Driver;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;


class ImageService
{
    /**
     * Returns the full URL of the image path.
     *
     * @param string $path The path to the image.
     * @return string The full URL of the image.
     */

    /**
     * Crops the image to a centred square (no stretching) and saves it as
     * WebP. Used for profile photos.
     */
    public function uploadCoverWebp(UploadedFile $file, string $folder, int $size = 512, int $quality = 85): string
    {
        $filename = Str::uuid() . '.webp';
        $path = storage_path('app/public/' . $folder);
        File::ensureDirectoryExists($path);

        $manager = new ImageManager(new Driver());
        $manager->read($file)
            ->cover($size, $size)
            ->toWebp($quality)
            ->save($path . '/' . $filename);

        return $folder . '/' . $filename;
    }

    /**
     * Like uploadAndConvertToWebp, but keeps the image's proportions (fits
     * inside maxWidth x maxHeight, never stretches or upscales) and keeps
     * transparency. Used for straps and "watch without strap" PNGs.
     */
    public function uploadAndFitWebp(
        UploadedFile $file,
        string $folder,
        int $maxWidth = 1200,
        int $maxHeight = 1200,
        int $quality = 90
    ): string {
        $filename = Str::uuid() . '.webp';
        $path = storage_path('app/public/' . $folder);
        File::ensureDirectoryExists($path);

        $manager = new ImageManager(new Driver());
        $manager->read($file)
            ->scaleDown($maxWidth, $maxHeight)
            ->toWebp($quality)
            ->save($path . '/' . $filename);

        return $folder . '/' . $filename;
    }

    public function getImagePath(string $path): string
    {
        return asset('storage/' . $path);
    }

    /**
     * Uploads an image and converts it to WebP format.
     *
     * @param UploadedFile $file The uploaded file.
     * @param string $folder The folder to save the image in.
     * @param int $width The width of the resized image.
     * @param int $height The height of the resized image.
     * @param int $quality The quality of the WebP image (0-100).
     * @return string The path to the saved image.
     */
    public function uploadAndConvertToWebp(
        UploadedFile $file,
        string $folder = 'users/images',
        int $width = 300,
        int $height = 300,
        int $quality = 90
    ): string {
        $extension = strtolower($file->getClientOriginalExtension());
        $filename = Str::uuid() . '.webp';
        $path = storage_path('app/public/' . $folder);

        // Ensure the folder exists
        File::ensureDirectoryExists($path);

        // If the image is already webp, just move it (skip conversion)
        if ($extension === 'webp') {
            $file->move($path, $filename);
            return $folder . '/' . $filename;
        }

        // Otherwise, convert to webp
        $manager = new ImageManager(new Driver());

        $manager->read($file)
            ->resize($width, $height)
            ->toWebp($quality)
            ->save($path . '/' . $filename);

        return $folder . '/' . $filename;
    }


    /**
     * Deletes an old image from storage.
     *
     * @param string $path The path to the image to delete.
     * @return void
     */
    public function deleteOldImage(string $path): void
    {
        $full = storage_path('app/public/' . $path);
        if (file_exists($full)) {
            unlink($full);
        }
    }
}
