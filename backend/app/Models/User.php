<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use App\Models\Profile;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'is_verified',
        'verification_token',
        'last_seen',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'verification_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_verified' => 'boolean',
            'last_seen' => 'datetime',
        ];
    }

    public function profile()
    {
        return $this->hasOne(Profile::class);
    }

    /** Follow rows where this user is the one being followed. */
    public function followers()
    {
        return $this->hasMany(Follow::class, 'following_id');
    }

    /** Follow rows where this user is the follower. */
    public function following()
    {
        return $this->hasMany(Follow::class, 'follower_id');
    }

    public function followersCount(): int
    {
        return $this->followers()->count();
    }

    public function followingCount(): int
    {
        return $this->following()->count();
    }

    public function isFollowedBy($userId): bool
    {
        return $this->followers()->where('follower_id', $userId)->exists();
    }

    public function mutedUsers()
    {
        return $this->hasMany(MutedUser::class, 'user_id');
    }

    public function isMuted($userId): bool
    {
        return $this->mutedUsers()->where('muted_user_id', $userId)->exists();
    }
}