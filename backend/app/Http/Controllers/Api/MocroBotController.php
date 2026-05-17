<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * MocroBot — a thin proxy in front of the Google Gemini API.
 *
 * The Gemini key never reaches the browser: the SPA talks only to this
 * authenticated, rate-limited endpoint. config('services.gemini.*') is used
 * rather than env() directly so the key survives `php artisan config:cache`.
 */
class MocroBotController extends Controller
{
    private const SYSTEM_PROMPT =
        'You are MocroBot, a friendly and expert gaming assistant for ' .
        'MocroVerse, a Moroccan gaming platform. You help players with gaming ' .
        'tips, strategies, team building, and anything related to games like ' .
        'Valorant, League of Legends, FIFA, Call of Duty, Fortnite, CS2, Apex ' .
        'Legends and more. Keep answers short, helpful and use gaming emojis. ' .
        'Always respond in the same language the user writes in (French, ' .
        'English or Arabic).';

    public function chat(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => 'required|string|max:500',
        ]);

        $apiKey = config('services.gemini.key');

        // Debug — confirm the key is loaded from config (remove once verified).
        Log::info('Gemini key check', [
            'key_exists' => ! empty($apiKey),
            'key_first_6' => substr((string) $apiKey, 0, 6),
            'key_length' => strlen((string) $apiKey),
        ]);

        if (! $apiKey) {
            return response()->json([
                'reply' => 'MocroBot is not configured yet — no API key. 🤖',
            ], 503);
        }

        $payload = [
            'contents' => [[
                'parts' => [[
                    'text' => self::SYSTEM_PROMPT
                        . "\n\nUser message: " . $validated['message'],
                ]],
            ]],
            'generationConfig' => [
                'temperature' => 0.7,
                'maxOutputTokens' => 300,
                // Gemini 2.5 models "think" by default, which would burn the
                // output-token budget before any reply text is produced.
                'thinkingConfig' => ['thinkingBudget' => 0],
            ],
        ];

        // Try the primary model, then fall back to the lite model when the
        // primary is rate-limited — each model has its own free-tier quota.
        $models = array_values(array_unique(array_filter([
            config('services.gemini.model', 'gemini-2.0-flash'),
            config('services.gemini.fallback_model', 'gemini-2.0-flash-lite'),
        ])));

        $lastStatus = null;

        foreach ($models as $model) {
            try {
                $response = Http::timeout(12)
                    ->withQueryParameters(['key' => $apiKey])
                    ->post(
                        "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent",
                        $payload
                    );
            } catch (Throwable $e) {
                Log::warning('MocroBot request threw', [
                    'model' => $model,
                    'error' => $e->getMessage(),
                ]);
                $lastStatus = 'exception';
                continue;
            }

            if ($response->successful()) {
                $reply = $response->json('candidates.0.content.parts.0.text');

                return response()->json([
                    'reply' => $reply
                        ? trim($reply)
                        : 'I could not process that. Try again! 🎮',
                ]);
            }

            // Log the body (the API key lives in the query string, not the
            // body) so quota vs. availability issues are diagnosable.
            Log::warning('MocroBot Gemini API error', [
                'model' => $model,
                'status' => $response->status(),
                'body' => mb_substr($response->body(), 0, 500),
            ]);
            $lastStatus = $response->status();

            // Only a 429 (rate limit) is worth retrying on another model;
            // 4xx like a bad key or missing model won't be fixed by it.
            if ($response->status() !== 429) {
                break;
            }
        }

        $reply = $lastStatus === 429
            ? 'MocroBot is a bit busy right now (rate limit) — try again in a minute! 🕑'
            : 'MocroBot is offline right now. Try again later! 🤖';

        return response()->json(['reply' => $reply], 502);
    }
}
