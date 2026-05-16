<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Log;
use Throwable;

class Notification extends Model
{
    protected $fillable = [
        'user_id',
        'type',
        'content',
        'data',
        'is_read',
    ];

    protected $casts = [
        'data' => 'array',
        'is_read' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Create a notification for a user.
     *
     * `content` keeps the plain message (a NOT NULL-friendly fallback) while
     * `data` carries the structured payload (sender, ids, avatar, …).
     * Failures are logged but never bubble up — a notification hiccup must
     * not break the action that triggered it (sending a message, etc.).
     */
    public static function createFor(
        int $userId,
        string $type,
        string $message,
        array $data = []
    ): void {
        try {
            static::create([
                'user_id' => $userId,
                'type' => $type,
                'content' => $message,
                'data' => array_merge(['message' => $message], $data),
                'is_read' => false,
            ]);
        } catch (Throwable $e) {
            Log::warning('Notification push failed', [
                'user_id' => $userId,
                'type' => $type,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
