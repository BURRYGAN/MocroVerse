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

    /**
     * GitHub OAuth — `user:email` scope so we always get the primary verified
     * email. GitHub returns it on the user payload via Socialite's getEmail().
     */
    public function redirectToGithub()
    {
        return Socialite::driver('github')
            ->stateless()
            ->scopes(['user:email'])
            ->redirect();
    }

    public function handleGithubCallback(): RedirectResponse
    {
        try {
            $socialUser = Socialite::driver('github')->stateless()->user();
        } catch (Throwable $e) {
            return $this->failureRedirect();
        }
        return $this->loginOrCreate($socialUser, 'github');
    }

    /**
     * Steam OpenID — Steam doesn't return an email. We can't reuse
     * loginOrCreate() (which keys on email), so we route through a
     * Steam-specific helper that keys on the Steam ID and synthesises an
     * `<steamid>@steam.mocroverse.local` email so the User row stays
     * well-formed without colliding with real provider emails.
     */
    public function redirectToSteam()
    {
        return Socialite::driver('steam')->redirect();
    }

    public function handleSteamCallback(): RedirectResponse
    {
        try {
            $socialUser = Socialite::driver('steam')->user();
        } catch (Throwable $e) {
            return $this->failureRedirect();
        }
        return $this->loginOrCreateBySteam($socialUser);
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

    /**
     * Steam variant of loginOrCreate. Steam doesn't expose an email, so we
     * key on the SteamID (the only stable identifier) and synthesise an
     * email of the form <steamid>@steam.mocroverse.local. Subsequent
     * Steam sign-ins resolve the same User row via that synthesised email.
     */
    private function loginOrCreateBySteam(SocialiteUser $socialUser): RedirectResponse
    {
        $steamId = $socialUser->getId();
        if (! $steamId) {
            return $this->failureRedirect();
        }

        $syntheticEmail = "{$steamId}@steam.mocroverse.local";
        $user = User::where('email', $syntheticEmail)->first();

        if (! $user) {
            $user = User::create([
                'name' => $socialUser->getNickname()
                    ?: $socialUser->getName()
                    ?: "steam-{$steamId}",
                'email' => $syntheticEmail,
                'password' => Hash::make(Str::random(40)),
                'role' => 'user',
                // Steam has authenticated this user via OpenID — trust it.
                'is_verified' => true,
            ]);
        } elseif (! $user->is_verified) {
            $user->forceFill(['is_verified' => true, 'verification_token' => null])->save();
        }

        $profile = Profile::firstOrNew(['user_id' => $user->id]);
        if (! $profile->exists) {
            $profile->pseudo = $socialUser->getNickname()
                ?: $socialUser->getName()
                ?: "steam-{$steamId}";
            if ($socialUser->getAvatar()) {
                $profile->avatar = $socialUser->getAvatar();
            }
            $profile->save();
        }

        $token = $user->createToken('oauth-steam')->plainTextToken;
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
