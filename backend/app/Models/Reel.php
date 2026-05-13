<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Reel extends Model
{
    protected $fillable = [
        'user_id',
        'video_path',
        'thumbnail_path',
        'caption',
        'likes_count',
        'comments_count',
        'saves_count',
        'views_count',
        'duration',
    ];

    protected $appends = ['video_url', 'thumbnail_url'];

    public function getVideoUrlAttribute(): ?string
    {
        return $this->video_path ? Storage::disk('public')->url($this->video_path) : null;
    }

    public function getThumbnailUrlAttribute(): ?string
    {
        return $this->thumbnail_path ? Storage::disk('public')->url($this->thumbnail_path) : null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function likes(): HasMany
    {
        return $this->hasMany(ReelLike::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(ReelComment::class);
    }

    public function saves(): HasMany
    {
        return $this->hasMany(ReelSave::class);
    }
}
