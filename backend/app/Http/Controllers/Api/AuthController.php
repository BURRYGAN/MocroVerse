<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Profile;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    /**
     * Reusable password rule — keep registration and password-change in sync.
     */
    private function passwordRule(): array
    {
        return [
            'required',
            'string',
            Password::min(8)->mixedCase()->numbers(),
        ];
    }

    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email:rfc|max:255|unique:users,email',
            'password' => $this->passwordRule(),
        ]);

        $token = Str::random(64);

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower($validated['email']),
            'password' => Hash::make($validated['password']),
            'role' => 'user',
            'is_verified' => false,
            'verification_token' => $token,
        ]);

        // Profile shell — mirrors the OAuth flow so every user is addressable.
        Profile::firstOrCreate(['user_id' => $user->id], [
            'pseudo' => $validated['name'],
        ]);

        $this->sendVerificationEmail($user, $token);

        return response()->json([
            'message' => 'Account created! Please check your email to activate your account.',
        ], 201);
    }

    public function verify(string $token)
    {
        $user = User::where('verification_token', $token)->first();

        if (! $user) {
            return response()->json([
                'message' => 'Invalid or expired verification link.',
            ], 400);
        }

        if ($user->is_verified) {
            return response()->json([
                'message' => 'Account already verified.',
            ], 200);
        }

        $user->forceFill([
            'is_verified' => true,
            'verification_token' => null,
        ])->save();

        $frontend = rtrim(config('app.frontend_url', 'http://localhost:5173'), '/');
        return redirect()->away("{$frontend}/auth?verified=true");
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', strtolower($validated['email']))->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid credentials'],
            ]);
        }

        if (! $user->is_verified) {
            return response()->json([
                'message' => 'Please verify your email before logging in.',
            ], 403);
        }

        $user->load('profile');
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user' => $user,
            'token' => $token,
        ]);
    }

    public function me(Request $request)
    {
        return response()->json($request->user()->load('profile'));
    }

    public function logout(Request $request)
    {
        $accessToken = $request->user()->currentAccessToken();
        if ($accessToken) {
            $accessToken->delete();
        }

        return response()->json([
            'message' => 'Logged out successfully',
        ]);
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => 'required|string',
            'password' => array_merge($this->passwordRule(), [
                'confirmed',
                'different:current_password',
            ]),
        ]);

        $user = $request->user();

        if (! Hash::check($request->input('current_password'), $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Current password is incorrect.'],
            ]);
        }

        $user->forceFill([
            'password' => Hash::make($request->input('password')),
        ])->save();

        $currentTokenId = optional($user->currentAccessToken())->id;
        $user->tokens()
            ->when($currentTokenId, fn ($q) => $q->where('id', '!=', $currentTokenId))
            ->delete();

        return response()->json([
            'message' => 'Password updated. Other sessions have been signed out.',
        ]);
    }

    /**
     * Send the styled HTML verification email. Failures are logged but never
     * throw — the user account is already created, and they can request a
     * re-send (future endpoint) if the mail provider misbehaves.
     */
    private function sendVerificationEmail(User $user, string $token): void
    {
        $base = rtrim(config('app.url', 'http://localhost:8000'), '/');
        $verifyUrl = "{$base}/api/auth/verify/{$token}";
        $appName = config('app.name', 'MocroVerse');

        $html = $this->verificationEmailHtml($user->name, $verifyUrl, $appName);

        try {
            Mail::html($html, function ($message) use ($user, $appName) {
                $message->to($user->email, $user->name)
                    ->subject("Activate your {$appName} account");
            });
        } catch (Throwable $e) {
            Log::warning('Verification email failed to send', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function verificationEmailHtml(string $name, string $url, string $appName): string
    {
        $safeName = e($name);
        $safeApp = e($appName);
        $safeUrl = e($url);

        return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Verify your {$safeApp} account</title>
</head>
<body style="margin:0;padding:0;background:#0a0d16;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e5e7eb;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0d16;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#1E3A5F;border-radius:18px;overflow:hidden;border:1px solid rgba(46,117,182,0.35);">
          <tr>
            <td style="padding:32px 32px 8px 32px;background:linear-gradient(135deg,#1E3A5F 0%,#2E75B6 100%);">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.22em;color:#bfdbfe;text-transform:uppercase;">{$safeApp}</div>
              <div style="margin-top:8px;font-size:24px;font-weight:800;color:#ffffff;letter-spacing:0.04em;">
                One last step
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px 8px 32px;color:#e0ecf9;font-size:15px;line-height:1.6;">
              Hey <strong style="color:#ffffff;">{$safeName}</strong>,
              <br /><br />
              Welcome to {$safeApp}! Tap the button below to activate your account and join the Moroccan gaming arena.
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 32px 8px 32px;">
              <a href="{$safeUrl}"
                 style="display:inline-block;padding:14px 28px;background:#2E75B6;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:0.12em;text-transform:uppercase;border-radius:12px;border:1px solid rgba(255,255,255,0.18);box-shadow:0 10px 30px rgba(46,117,182,0.45);">
                Activate my account
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 32px 24px 32px;color:#9ec5f0;font-size:12px;line-height:1.6;text-align:center;">
              If the button doesn't work, copy this link into your browser:
              <br />
              <a href="{$safeUrl}" style="color:#bfdbfe;word-break:break-all;">{$safeUrl}</a>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background:#0f223a;color:#7aa2cf;font-size:11px;line-height:1.5;text-align:center;border-top:1px solid rgba(46,117,182,0.25);">
              Didn't sign up? You can safely ignore this email — the link will expire on its own.
            </td>
          </tr>
        </table>
        <div style="margin-top:18px;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#475569;">
          {$safeApp} · Built in Morocco
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
    }
}
