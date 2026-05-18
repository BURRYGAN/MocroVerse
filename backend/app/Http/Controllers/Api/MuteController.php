<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MutedUser;
use Illuminate\Http\Request;

class MuteController extends Controller
{
    /** Toggle muting notifications from {userId} for the authenticated user. */
    public function toggle(Request $request, $userId)
    {
        $me = $request->user();

        if ((int) $me->id === (int) $userId) {
            return response()->json([
                'message' => 'You cannot mute yourself.',
            ], 422);
        }

        $existing = MutedUser::where('user_id', $me->id)
            ->where('muted_user_id', $userId)
            ->first();

        if ($existing) {
            $existing->delete();

            return response()->json([
                'muted' => false,
                'message' => 'User unmuted.',
            ]);
        }

        MutedUser::create([
            'user_id' => $me->id,
            'muted_user_id' => $userId,
        ]);

        return response()->json([
            'muted' => true,
            'message' => 'User muted. You will no longer get notifications from them.',
        ]);
    }

    public function isMuted(Request $request, $userId)
    {
        $muted = MutedUser::where('user_id', $request->user()->id)
            ->where('muted_user_id', $userId)
            ->exists();

        return response()->json(['muted' => $muted]);
    }
}
