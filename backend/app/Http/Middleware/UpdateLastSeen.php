<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Stamps the authenticated user's `last_seen` on each request so the online
 * indicator can tell who is currently active.
 *
 * A direct query (rather than $user->update()) keeps this cheap and avoids
 * bumping `updated_at` on every single API call.
 */
class UpdateLastSeen
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();

        if ($user) {
            DB::table('users')
                ->where('id', $user->id)
                ->update(['last_seen' => now()]);
        }

        return $next($request);
    }
}
