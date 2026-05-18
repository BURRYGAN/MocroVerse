<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Follow;
use App\Models\MutedUser;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Http\Request;

class FollowController extends Controller
{
    /** Toggle follow/unfollow for the authenticated user against {userId}. */
    public function follow(Request $request, $userId)
    {
        $me = $request->user();

        if ((int) $me->id === (int) $userId) {
            return response()->json([
                'message' => 'You cannot follow yourself.',
            ], 422);
        }

        $target = User::findOrFail($userId);

        $existing = Follow::where('follower_id', $me->id)
            ->where('following_id', $target->id)
            ->first();

        if ($existing) {
            $existing->delete();

            return response()->json([
                'message' => 'Unfollowed successfully.',
                'following' => false,
                'followers_count' => $target->followersCount(),
            ]);
        }

        Follow::create([
            'follower_id' => $me->id,
            'following_id' => $target->id,
        ]);

        // Notify the target — unless they have muted the follower.
        $muted = MutedUser::where('user_id', $target->id)
            ->where('muted_user_id', $me->id)
            ->exists();

        if (! $muted) {
            $me->loadMissing('profile');
            Notification::createFor(
                (int) $target->id,
                'new_follower',
                "{$me->name} started following you",
                [
                    'sender_id' => $me->id,
                    'sender_name' => $me->name,
                    'sender_avatar' => optional($me->profile)->avatar_url,
                ]
            );
        }

        return response()->json([
            'message' => 'Followed successfully.',
            'following' => true,
            'followers_count' => $target->followersCount(),
        ]);
    }

    public function followers(Request $request, $userId)
    {
        $rows = Follow::where('following_id', $userId)
            ->with(['follower:id,name', 'follower.profile'])
            ->latest()
            ->get()
            ->map(fn ($f) => $this->userCard($f->follower))
            ->values();

        return response()->json($rows);
    }

    public function following(Request $request, $userId)
    {
        $rows = Follow::where('follower_id', $userId)
            ->with(['following:id,name', 'following.profile'])
            ->latest()
            ->get()
            ->map(fn ($f) => $this->userCard($f->following))
            ->values();

        return response()->json($rows);
    }

    /** Compact public card for one user. */
    private function userCard(?User $user): array
    {
        $profile = optional($user)->profile;

        return [
            'id' => optional($user)->id,
            'name' => optional($user)->name,
            'pseudo' => optional($profile)->pseudo,
            'avatar_url' => optional($profile)->avatar_url,
        ];
    }
}
