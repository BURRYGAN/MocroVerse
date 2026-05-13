<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Drivers\Gd\Driver as GdDriver;
use Intervention\Image\Drivers\Imagick\Driver as ImagickDriver;
use Intervention\Image\ImageManager;
use Throwable;

/**
 * Tiny wrapper around intervention/image that:
 *  - Resizes + recompresses uploads when GD or Imagick is loaded.
 *  - Falls back to plain Storage::put() when neither extension is available,
 *    so file uploads still work in PHP installs without an image driver.
 */
class ImageCompressor
{
    /** Store a profile avatar — max 400×400 @ 80% JPEG. */
    public static function storeAvatar(UploadedFile $file, int $userId): string
    {
        return self::store($file, "avatars/{$userId}", 400, 400, 80);
    }

    /** Store a banner — max 1200×400 @ 85% JPEG. */
    public static function storeBanner(UploadedFile $file, int $userId): string
    {
        return self::store($file, "banners/{$userId}", 1200, 400, 85);
    }

    /** Store a reel thumbnail — max 640×360 @ 80% JPEG. */
    public static function storeThumbnail(UploadedFile $file, int $userId): string
    {
        return self::store($file, "reels/{$userId}/thumbnails", 640, 360, 80);
    }

    /**
     * Resize + recompress and write to the public disk.
     * Returns the relative storage path (e.g. "avatars/3/abc.jpg").
     */
    public static function store(
        UploadedFile $file,
        string $directory,
        int $maxWidth,
        int $maxHeight,
        int $quality
    ): string {
        $driver = self::driver();

        // No image driver available — just store the file as-is.
        if (! $driver) {
            return $file->store($directory, 'public');
        }

        try {
            $manager = new ImageManager($driver);
            $image = $manager->read($file->getRealPath());

            // Scale down to fit inside the max box; keeps the aspect ratio.
            $image->scaleDown(width: $maxWidth, height: $maxHeight);

            $filename = Str::random(40) . '.jpg';
            $relativePath = trim($directory, '/') . '/' . $filename;

            $encoded = $image->toJpeg($quality);

            Storage::disk('public')->put($relativePath, (string) $encoded);

            return $relativePath;
        } catch (Throwable $e) {
            Log::warning('Image compression failed, falling back to raw store', [
                'directory' => $directory,
                'error' => $e->getMessage(),
            ]);
            return $file->store($directory, 'public');
        }
    }

    private static function driver(): GdDriver|ImagickDriver|null
    {
        if (extension_loaded('gd')) {
            return new GdDriver();
        }
        if (extension_loaded('imagick')) {
            return new ImagickDriver();
        }
        return null;
    }
}
