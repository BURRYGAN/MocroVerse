<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReelSave extends Model
{
    protected $fillable = [
        'user_id',
        'reel_id',
    ];
}
