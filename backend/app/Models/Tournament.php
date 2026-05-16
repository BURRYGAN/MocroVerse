<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tournament extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'game',
        'mode',
        'format',
        'prize',
        'description',
        'max_participants',
        'starts_at',
        'status',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'max_participants' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function participants(): HasMany
    {
        return $this->hasMany(TournamentParticipant::class);
    }
}
