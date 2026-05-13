<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Profile;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class SocialAuthController extends Controller
{
    public function redirectToDiscord()
    {
        return Socialite::driver('discord')
            ->stateless()
            ->scopes(['identify', 'email'])
            ->redirect();
    }

    public function handleDiscordCallback(): RedirectResponse
    {
        try {
            $socialUser = Socialite::driver('discord')->stateless()->user();
        } catch (Throwable $e) {
            return $this->failureRedirect();
        }
        return $this->loginOrCreate($socialUser, 'discord');
    }

    public function redirectToGoogle()
    {
        return Socialite::driver('google')
            ->stateless()
            ->scopes(['openid', 'profile', 'email'])
            ->redirect();
    }

    public function handleGoogleCallback(): RedirectResponse
    {
        try {
            $socialUser = Socialite::driver('google')->stateless()->user();
        } catch (Throwable $e) {
            return $this->failureRedirect();
        }
        return $this->loginOrCreate($socialUser, 'google');
    }

    private function loginOrCreate(SocialiteUser $socialUser, string $provider): RedirectResponse
    {
        $email = $socialUser->getEmail();
        if (! $email) {
            return $this->failureRedirect();
        }

        $user = User::where('email', $email)->first();

        if (! $user) {
            $user = User::create([
                'name' => $socialUser->getName()
                    ?: $socialUser->getNickname()
                    ?: Str::before($email, '@'),
                'email' => $email,
                'password' => Hash::make(Str::random(40)),
                'role' => 'user',
                // Discord / Google have already verified this email for us.
                'is_verified' => true,
            ]);
        } elseif (! $user->is_verified) {
            // First successful OAuth → trust the provider, mark verified.
            $user->forceFill(['is_verified' => true, 'verification_token' => null])->save();
        }

        // Ensure a profile exists; capture provider avatar on first contact.
        $profile = Profile::firstOrNew(['user_id' => $user->id]);
        if (! $profile->exists) {
            $profile->pseudo = $socialUser->getNickname()
                ?: $socialUser->getName()
                ?: Str::before($email, '@');
            if ($socialUser->getAvatar()) {
                $profile->avatar = $socialUser->getAvatar();
            }
            $profile->save();
        }

        // Mint a Sanctum token for this device/session.
        $token = $user->createToken("oauth-{$provider}")->plainTextToken;

        $user->load('profile');

        return $this->successRedirect($token, $user);
    }

    private function successRedirect(string $token, User $user): RedirectResponse
    {
        $frontend = rtrim(config('app.frontend_url') ?: env('FRONTEND_URL', 'http://localhost:5173'), '/');
        $payload = http_build_query([
            'token' => $token,
            'user' => json_encode($user),
        ]);
        return redirect()->away("{$frontend}/auth/callback?{$payload}");
    }

    private function failureRedirect(): RedirectResponse
    {
        $frontend = rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/');
        return redirect()->away("{$frontend}/login?error=failed");
    }
}
