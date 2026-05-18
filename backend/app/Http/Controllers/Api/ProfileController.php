<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Friend;
use App\Models\MutedUser;
use App\Models\Profile;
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
        ]);
    }

    private function friendsCount($userId): int
    {
        return Friend::where(function ($q) use ($userId) {
            $q->where('sender_id', $userId)->orWhere('receiver_id', $userId);
        })->where('status', 'accepted')->count();
    }

    public function updateProfile(Request $request)
    {
        $request->validate([
            'pseudo' => 'nullable|string|max:60',
            'bio' => 'nullable|string|max:1000',
            'city' => 'nullable|string|max:60',
            'games' => 'nullable|string|max:255',
            'rank' => 'nullable|string|max:60',
            // `avatar` may be a file upload or a plain URL string (backwards compat).
            'avatar' => 'nullable',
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

        $profile->update($payload);
        $profile->refresh();

        return response()->json([
            'message' => 'Profile updated',
            'profile' => $profile,
        ]);
    }
}
