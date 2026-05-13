<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Profile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MapController extends Controller
{
    /**
     * GET /api/map/gamers
     *
     * Returns the players who chose to surface a city on their profile.
     *
     * PRIVACY:
     *  - We never read or store the user's real GPS / IP location.
     *  - Coordinates are city centers only, never exact user location.
     *    The frontend maps `profiles.city` to a fixed city-center coordinate.
     *  - We deliberately omit `email`, `password`, IP, and any precise data.
     *  - Only profiles where `city` IS NOT NULL are returned, so opting out
     *    is as simple as clearing the city field on your profile.
     */
    public function gamers(Request $request)
    {
        $onlineWindow = now()->subMinutes(5);

        $rows = Profile::query()
            ->join('users', 'users.id', '=', 'profiles.user_id')
            ->whereNotNull('profiles.city')
            ->where('profiles.city', '!=', '')
            ->select([
                'profiles.id as profile_id',
                'profiles.user_id',
                'profiles.pseudo',
                'profiles.avatar',
                'profiles.city',
                'profiles.rank',
                'profiles.games',
                'users.name as user_name',
                'users.role',
            ])
            ->orderBy('profiles.city')
            ->get();

        if ($rows->isEmpty()) {
            return response()->json([]);
        }

        $userIds = $rows->pluck('user_id')->all();

        // Online = a Sanctum token from this user was used within the last 5 minutes.
        $onlineIds = DB::table('personal_access_tokens')
            ->where('tokenable_type', \App\Models\User::class)
            ->whereIn('tokenable_id', $userIds)
            ->where('last_used_at', '>=', $onlineWindow)
            ->pluck('tokenable_id')
            ->unique()
            ->flip();

        $out = $rows->map(function ($row) use ($onlineIds) {
            return [
                // Identifiers — strictly the safe ones.
                'id' => (int) $row->user_id,
                'pseudo' => $row->pseudo ?: $row->user_name,
                'avatar' => $row->avatar
                    ? (preg_match('/^https?:\/\//i', $row->avatar)
                        ? $row->avatar
                        : url('storage/' . ltrim($row->avatar, '/')))
                    : null,
                'city' => $row->city,
                'rank' => $row->rank,
                'games' => $row->games,
                'role' => $row->role,
                'is_online' => $onlineIds->has((int) $row->user_id),
            ];
        });

        return response()->json($out->values());
    }
}
