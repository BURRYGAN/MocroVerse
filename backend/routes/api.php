<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FollowController;
use App\Http\Controllers\Api\FriendController;
use App\Http\Controllers\Api\LfgController;
use App\Http\Controllers\Api\MuteController;
use App\Http\Controllers\Api\MapController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\MocroBotController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ReelController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SocialAuthController;
use App\Http\Controllers\Api\TournamentController;
use Illuminate\Support\Facades\Route;

Route::get('/test', function () {
    return response()->json([
        'message' => 'MocroVerse API is working',
    ]);
});

/* -------------------------------------------------------------------------- */
/*  Public — auth + OAuth                                                      */
/*                                                                             */
/*  Throttled to slow down credential-stuffing and mass-registration spam.     */
/* -------------------------------------------------------------------------- */
Route::middleware('throttle:10,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::get('/auth/discord/redirect', [SocialAuthController::class, 'redirectToDiscord']);
Route::get('/auth/discord/callback', [SocialAuthController::class, 'handleDiscordCallback']);
Route::get('/auth/google/redirect', [SocialAuthController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [SocialAuthController::class, 'handleGoogleCallback']);
Route::get('/auth/github/redirect', [SocialAuthController::class, 'redirectToGithub']);
Route::get('/auth/github/callback', [SocialAuthController::class, 'handleGithubCallback']);
Route::get('/auth/steam/redirect', [SocialAuthController::class, 'redirectToSteam']);
Route::get('/auth/steam/callback', [SocialAuthController::class, 'handleSteamCallback']);

// Public — clicked from a verification email
Route::get('/auth/verify/{token}', [AuthController::class, 'verify']);

/* -------------------------------------------------------------------------- */
/*  Authenticated                                                              */
/*                                                                             */
/*  cache.headers:30 only attaches Cache-Control on safe GETs (no-op on        */
/*  POST/PUT/DELETE — see App\Http\Middleware\CacheResponseHeaders).           */
/* -------------------------------------------------------------------------- */
Route::middleware([
    'auth:sanctum',
    'cache.headers:30',
    \App\Http\Middleware\UpdateLastSeen::class,
])->group(function () {

    // Account
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/password', [AuthController::class, 'changePassword']);
    Route::get('/profile', [ProfileController::class, 'getProfile']);
    Route::post('/profile', [ProfileController::class, 'updateProfile']);

    // Follow / mute system
    Route::get('/users/{userId}/profile', [ProfileController::class, 'showUser']);
    Route::post('/users/{userId}/follow', [FollowController::class, 'follow']);
    Route::get('/users/{userId}/followers', [FollowController::class, 'followers']);
    Route::get('/users/{userId}/following', [FollowController::class, 'following']);
    Route::post('/users/{userId}/mute', [MuteController::class, 'toggle']);
    Route::get('/users/{userId}/mute', [MuteController::class, 'isMuted']);

    // Public profile tabs
    Route::get('/users/{userId}/reels', [ProfileController::class, 'userReels']);
    Route::get('/users/{userId}/lfg', [ProfileController::class, 'userLfg']);
    Route::get('/users/{userId}/tournaments', [ProfileController::class, 'userTournaments']);

    // Social graph
    Route::post('/friends/request', [FriendController::class, 'sendRequest']);
    Route::post('/friends/respond/{id}', [FriendController::class, 'respondRequest']);
    Route::get('/friends', [FriendController::class, 'listFriends']);
    Route::get('/friends/pending', [FriendController::class, 'pendingRequests']);
    Route::get('/friends/pending-count', [FriendController::class, 'pendingCount']);
    Route::get('/friends/online-count', [FriendController::class, 'onlineFriends']);
    Route::delete('/friends/{id}', [FriendController::class, 'removeFriend']);

    // Chat
    Route::post('/messages', [MessageController::class, 'sendMessage']);
    Route::get('/messages/unread-count', [MessageController::class, 'unreadCount']);
    Route::get('/messages/{userId}', [MessageController::class, 'getConversation']);

    // Reels
    Route::get('/reels', [ReelController::class, 'index']);
    Route::post('/reels', [ReelController::class, 'store']);
    Route::get('/reels/{id}', [ReelController::class, 'show']);
    Route::delete('/reels/{id}', [ReelController::class, 'destroy']);
    Route::post('/reels/{id}/like', [ReelController::class, 'toggleLike']);
    Route::post('/reels/{id}/save', [ReelController::class, 'toggleSave']);
    Route::get('/reels/{id}/comments', [ReelController::class, 'listComments']);
    Route::post('/reels/{id}/comments', [ReelController::class, 'storeComment']);
    Route::delete('/reels/{id}/comments/{commentId}', [ReelController::class, 'destroyComment']);

    // Map — city-center coordinates only, never exact user location.
    Route::get('/map/gamers', [MapController::class, 'gamers']);

    // LFG
    Route::get('/lfg', [LfgController::class, 'index']);
    Route::post('/lfg', [LfgController::class, 'store']);
    Route::delete('/lfg/{id}', [LfgController::class, 'destroy']);

    // Tournaments
    Route::get('/tournaments', [TournamentController::class, 'index']);
    Route::post('/tournaments', [TournamentController::class, 'store']);
    Route::get('/tournaments/{id}', [TournamentController::class, 'show']);
    Route::post('/tournaments/{id}/join', [TournamentController::class, 'join']);
    Route::post('/tournaments/{id}/leave', [TournamentController::class, 'leave']);
    Route::post('/tournaments/{id}/status', [TournamentController::class, 'updateStatus']);
    Route::delete('/tournaments/{id}', [TournamentController::class, 'destroy']);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);

    // Reports
    Route::post('/reports', [ReportController::class, 'store']);

    // MocroBot AI assistant — throttled to protect the Gemini free-tier quota.
    Route::post('/mocrobot/chat', [MocroBotController::class, 'chat'])
        ->middleware('throttle:20,1');

    // Role-gated debug endpoints
    Route::middleware('role:admin')->get('/admin-only', function () {
        return response()->json(['message' => 'Welcome Admin']);
    });
    Route::middleware('role:admin,moderator')->get('/staff-only', function () {
        return response()->json(['message' => 'Welcome Staff']);
    });

    // Moderation
    Route::middleware('role:admin,moderator')->group(function () {
        Route::get('/admin/reports', [ReportController::class, 'index']);
        Route::put('/admin/reports/{id}', [ReportController::class, 'updateStatus']);
    });
});
