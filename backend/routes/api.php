<?php

use App\Http\Controllers\Api\FriendController;
use App\Http\Controllers\Api\LfgController;
use App\Http\Controllers\Api\MapController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ReelController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SocialAuthController;

Route::get('/test', function () {
    return response()->json([
        'message' => 'MocroVerse API is working'
    ]);
});

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::get('/auth/discord/redirect', [SocialAuthController::class, 'redirectToDiscord']);
Route::get('/auth/discord/callback', [SocialAuthController::class, 'handleDiscordCallback']);
Route::get('/auth/google/redirect', [SocialAuthController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [SocialAuthController::class, 'handleGoogleCallback']);

Route::middleware(['auth:sanctum', 'cache.headers:30'])->group(function () {

    Route::post('/friends/request', [FriendController::class, 'sendRequest']);
    Route::post('/friends/respond/{id}', [FriendController::class, 'respondRequest']);
    Route::get('/friends', [FriendController::class, 'listFriends']);
    Route::get('/friends/pending', [FriendController::class, 'pendingRequests']);

    Route::post('/messages', [MessageController::class, 'sendMessage']);
    Route::get('/messages/{userId}', [MessageController::class, 'getConversation']);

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

    Route::get('/lfg', [LfgController::class, 'index']);
    Route::post('/lfg', [LfgController::class, 'store']);
    Route::delete('/lfg/{id}', [LfgController::class, 'destroy']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);

    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/profile', [ProfileController::class, 'getProfile']);
    Route::post('/profile', [ProfileController::class, 'updateProfile']);

    Route::middleware(['auth:sanctum', 'role:admin'])->get('/admin-only', function () {
    return response()->json(['message' => 'Welcome Admin']);});

    Route::middleware(['auth:sanctum', 'role:admin,moderator'])->get('/staff-only', function () {
    return response()->json(['message' => 'Welcome Staff']);});

    Route::middleware('auth:sanctum')->post('/reports', [ReportController::class, 'store']);

    Route::middleware(['auth:sanctum', 'role:admin,moderator'])->get('/admin/reports', [ReportController::class, 'index']);

    Route::middleware(['auth:sanctum', 'role:admin,moderator'])->put('/admin/reports/{id}', [ReportController::class, 'updateStatus']);
});