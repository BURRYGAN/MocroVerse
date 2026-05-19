<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Profile extends Model
{
    protected $fillable = [
        'user_id',
        'pseudo',
        'avatar',
        'banner',
        'bio',
        'city',
        'games',
        'rank',
        'xp',
        'level'
    ];

    protected $appends = ['avatar_url', 'banner_url'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function getAvatarUrlAttribute(): ?string
    {
        return $this->resolveMediaUrl($this->avatar);
    }

    public function getBannerUrlAttribute(): ?string
    {
        return $this->resolveMediaUrl($this->banner);
    }

    /** Turn a stored path into a public URL; pass external URLs through as-is. */
    private function resolveMediaUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (preg_match('/^https?:\/\//i', $path)) {
            return $path;
        }
        return Storage::disk('public')->url($path);
    }
}
