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

        if (! $apiKey) {
            return response()->json([
                'reply' => 'MocroBot is not configured yet — no API key. 🤖',
            ], 503);
        }

        $model = config('services.gemini.model', 'gemini-2.0-flash');
        $endpoint = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent";

        try {
            $response = Http::timeout(20)
                ->withQueryParameters(['key' => $apiKey])
                ->post($endpoint, [
                    'contents' => [[
                        'parts' => [[
                            'text' => self::SYSTEM_PROMPT
                                . "\n\nUser message: " . $validated['message'],
                        ]],
                    ]],
                    'generationConfig' => [
                        'temperature' => 0.7,
                        'maxOutputTokens' => 300,
                    ],
                ]);
        } catch (Throwable $e) {
            Log::warning('MocroBot request threw', ['error' => $e->getMessage()]);

            return response()->json([
                'reply' => 'MocroBot is offline right now. Try again later! 🤖',
            ], 502);
        }

        if ($response->failed()) {
            // Log status only — never the URL, which carries the API key.
            Log::warning('MocroBot Gemini API error', [
                'status' => $response->status(),
            ]);

            return response()->json([
                'reply' => 'MocroBot is offline right now. Try again later! 🤖',
            ], 502);
        }

        $reply = $response->json('candidates.0.content.parts.0.text');

        return response()->json([
            'reply' => $reply ? trim($reply) : 'I could not process that. Try again! 🎮',
        ]);
    }
}
