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
        'bio',
        'city',
        'games',
        'rank',
        'xp',
        'level'
    ];

    protected $appends = ['avatar_url'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function getAvatarUrlAttribute(): ?string
    {
        $path = $this->avatar;
        if (! $path) {
            return null;
        }
        // External URL — return as-is.
        if (preg_match('/^https?:\/\//i', $path)) {
            return $path;
        }
        return Storage::disk('public')->url($path);
    }
}
