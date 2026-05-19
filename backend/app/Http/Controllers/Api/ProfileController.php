<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Friend;
use App\Models\LfgPost;
use App\Models\MutedUser;
use App\Models\Profile;
use App\Models\Reel;
use App\Models\Tournament;
use App\Models\User;
use App\Support\ImageCompressor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function getProfile(Request $request)
    {
        $user = $request->user();
        $profile = Profile::firstOrCreate(['user_id' => $user->id]);

        // Keep every profile field the edit page already relies on, plus the
        // social counts the new stats row needs.
        $data = $profile->toArray();
        $data['followers_count'] = $user->followersCount();
        $data['following_count'] = $user->followingCount();
        $data['friends_count'] = $this->friendsCount($user->id);

        return response()->json($data);
    }

    /** Public profile of any user, for the /users/:id page. */
    public function showUser(Request $request, $userId)
    {
        $user = User::with('profile')->findOrFail($userId);
        $viewerId = (int) $request->user()->id;
        $isSelf = $viewerId === (int) $user->id;

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
            'profile' => $user->profile,
            'followers_count' => $user->followersCount(),
            'following_count' => $user->followingCount(),
            'friends_count' => $this->friendsCount($user->id),
            'is_self' => $isSelf,
            'is_following' => $isSelf ? false : $user->isFollowedBy($viewerId),
            'is_muted' => $isSelf
                ? false
                : MutedUser::where('user_id', $viewerId)
                    ->where('muted_user_id', $user->id)
                    ->exists(),
            'friend_status' => $isSelf
                ? null
                : $this->friendStatus($viewerId, (int) $user->id),
            'created_at' => $user->created_at,
        ]);
    }

    /** Reels authored by {userId} — for the profile Reels tab. */
    public function userReels(Request $request, $userId)
    {
        $reels = Reel::where('user_id', $userId)
            ->latest()
            ->paginate(12);

        return response()->json($reels);
    }

    /** LFG posts authored by {userId} — for the profile LFG tab. */
    public function userLfg(Request $request, $userId)
    {
        $posts = LfgPost::where('user_id', $userId)
            ->latest()
            ->paginate(10);

        return response()->json($posts);
    }

    /** Tournaments {userId} created or joined — for the profile Tournaments tab. */
    public function userTournaments(Request $request, $userId)
    {
        $userId = (int) $userId;

        $tournaments = Tournament::where('user_id', $userId)
            ->orWhereHas('participants', fn ($q) => $q->where('user_id', $userId))
            ->withCount('participants')
            ->latest()
            ->paginate(12);

        return response()->json($tournaments);
    }

    private function friendsCount($userId): int
    {
        return Friend::where(function ($q) use ($userId) {
            $q->where('sender_id', $userId)->orWhere('receiver_id', $userId);
        })->where('status', 'accepted')->count();
    }

    /** Relationship status between two users: pending|accepted|rejected|null. */
    private function friendStatus(int $viewerId, int $targetId): ?string
    {
        $row = Friend::where(function ($q) use ($viewerId, $targetId) {
            $q->where('sender_id', $viewerId)->where('receiver_id', $targetId);
        })->orWhere(function ($q) use ($viewerId, $targetId) {
            $q->where('sender_id', $targetId)->where('receiver_id', $viewerId);
        })->first();

        return $row?->status;
    }

    public function updateProfile(Request $request)
    {
        $request->validate([
            'pseudo' => 'nullable|string|max:60',
            'bio' => 'nullable|string|max:1000',
            'city' => 'nullable|string|max:60',
            'games' => 'nullable|string|max:255',
            'rank' => 'nullable|string|max:60',
            // `avatar` / `banner` may be a file upload or a plain URL string.
            'avatar' => 'nullable',
            'banner' => 'nullable',
        ]);

        if ($request->hasFile('avatar')) {
            $request->validate([
                'avatar' => 'image|mimes:jpeg,jpg,png,webp|max:2048',
            ]);
        } elseif (filled($request->input('avatar'))) {
            $request->validate([
                'avatar' => 'string|max:2048',
            ]);
        }

        if ($request->hasFile('banner')) {
            $request->validate([
                'banner' => 'image|mimes:jpeg,jpg,png,webp|max:4096',
            ]);
        } elseif (filled($request->input('banner'))) {
            $request->validate([
                'banner' => 'string|max:2048',
            ]);
        }

        $userId = $request->user()->id;

        $profile = Profile::firstOrCreate(['user_id' => $userId]);

        $payload = [
            'pseudo' => $request->input('pseudo'),
            'bio' => $request->input('bio'),
            'city' => $request->input('city'),
            'games' => $request->input('games'),
            'rank' => $request->input('rank'),
        ];

        if ($request->hasFile('avatar')) {
            // Delete previous local avatar (if any) so we don't pile up files.
            if ($profile->avatar && ! preg_match('/^https?:\/\//i', $profile->avatar)) {
                Storage::disk('public')->delete($profile->avatar);
            }
            $payload['avatar'] = ImageCompressor::storeAvatar($request->file('avatar'));
        } elseif ($request->has('avatar')) {
            $payload['avatar'] = $request->input('avatar') ?: null;
        }

        if ($request->hasFile('banner')) {
            // Delete previous local banner (if any) so we don't pile up files.
            if ($profile->banner && ! preg_match('/^https?:\/\//i', $profile->banner)) {
                Storage::disk('public')->delete($profile->banner);
            }
            $payload['banner'] = ImageCompressor::storeBanner($request->file('banner'));
        } elseif ($request->has('banner')) {
            $payload['banner'] = $request->input('banner') ?: null;
        }

        $profile->update($payload);
        $profile->refresh();

        return response()->json([
            'message' => 'Profile updated',
            'profile' => $profile,
        ]);
    }
}
