<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Profile;
use App\Support\ImageCompressor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function getProfile(Request $request)
    {
        $profile = Profile::where('user_id', $request->user()->id)->first();

        return response()->json($profile);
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
            // Delete previous local avatar (if any)
            if ($profile->avatar && ! preg_match('/^https?:\/\//i', $profile->avatar)) {
                Storage::disk('public')->delete($profile->avatar);
            }
            $payload['avatar'] = ImageCompressor::storeAvatar(
                $request->file('avatar'),
                $userId
            );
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
