<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Drivers\Gd\Driver as GdDriver;
use Intervention\Image\Drivers\Imagick\Driver as ImagickDriver;
use Intervention\Image\ImageManager;
use Throwable;

/**
 * Thin wrapper around intervention/image v3.
 *
 *  - Avatar: max 400 px wide, WebP @ 80 %, kept-aspect.
 *  - Banner: max 1200 px wide, WebP @ 85 %, kept-aspect.
 *  - Thumbnail (reels): max 640 px wide, WebP @ 80 %, kept-aspect.
 *
 * WebP is ~30 % smaller than JPEG at the same visual quality and is
 * supported by every current browser.
 *
 * Falls back to a raw store when neither GD nor Imagick is loaded so the
 * upload pipeline never dies. A warning is logged in that case so the cause
 * is obvious in the Laravel log.
 */
class ImageCompressor
{
    public static function storeAvatar(UploadedFile $file): string
    {
        return self::store($file, 'avatars', 400, 80);
    }

    public static function storeBanner(UploadedFile $file): string
    {
        return self::store($file, 'banners', 1200, 85);
    }

    public static function storeThumbnail(UploadedFile $file): string
    {
        return self::store($file, 'reels/thumbnails', 640, 80);
    }

    /**
     * Resize + recompress + write to the public disk.
     * Returns the relative storage path (e.g. "avatars/65a1f0.webp").
     */
    public static function store(
        UploadedFile $file,
        string $directory,
        int $maxWidth,
        int $quality
    ): string {
        $directory = trim($directory, '/');

        // Make sure the target folder exists (Storage::put would create it
        // anyway, but the user spec asks for an explicit makeDirectory).
        if (! Storage::disk('public')->exists($directory)) {
            Storage::disk('public')->makeDirectory($directory);
        }

        $driver = self::driver();

        if (! $driver) {
            Log::warning(
                'Image compression skipped — neither GD nor Imagick is loaded. ' .
                'Enable extension=gd in your php.ini.'
            );
            return $file->store($directory, 'public');
        }

        try {
            $manager = new ImageManager($driver);
            $image = $manager->read($file->getRealPath());

            // Width-only resize. scaleDown() keeps the aspect ratio AND only
            // shrinks (never enlarges), so small uploads stay small.
            $image->scaleDown(width: $maxWidth);

            $filename = uniqid('', true) . '.webp';
            $relativePath = "{$directory}/{$filename}";

            $encoded = $image->toWebp($quality);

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
