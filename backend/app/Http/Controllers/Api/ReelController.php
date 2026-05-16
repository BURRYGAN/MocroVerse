<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\Reel;
use App\Models\ReelComment;
use App\Models\ReelLike;
use App\Models\ReelSave;
use App\Support\ImageCompressor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ReelController extends Controller
{
    private function decorate(Reel $reel, ?int $userId): Reel
    {
        $reel->liked_by_me = $userId
            ? ReelLike::where('reel_id', $reel->id)->where('user_id', $userId)->exists()
            : false;
        $reel->saved_by_me = $userId
            ? ReelSave::where('reel_id', $reel->id)->where('user_id', $userId)->exists()
            : false;
        return $reel;
    }

    public function index(Request $request)
    {
        $userId = $request->user()?->id;

        // Eager-load the user + their profile (avatar URL lives on the
        // profile). We deliberately do NOT eager-load `likes` / `comments`
        // here — the feed only needs counts, and those are denormalized as
        // `likes_count` / `comments_count` / `saves_count` columns on the
        // reel itself. Loading every like/comment would actually *cause* the
        // N+1 blowup we're trying to avoid.
        $reels = Reel::with(['user:id,name,role', 'user.profile'])
            ->orderByDesc('created_at')
            ->paginate(10);

        $reels->getCollection()->transform(fn (Reel $r) => $this->decorate($r, $userId));

        return response()->json([
            'data' => $reels->items(),
            'meta' => [
                'current_page' => $reels->currentPage(),
                'last_page' => $reels->lastPage(),
                'per_page' => $reels->perPage(),
                'total' => $reels->total(),
            ],
        ]);
    }

    public function show(Request $request, $id)
    {
        $reel = Reel::with(['user:id,name,role'])->findOrFail($id);
        $this->decorate($reel, $request->user()?->id);
        $reel->increment('views_count');

        return response()->json($reel);
    }

    public function store(Request $request)
    {
        $request->validate([
            'video' => 'required|file|mimetypes:video/mp4,video/quicktime,video/webm,video/x-matroska|max:102400',
            'caption' => 'nullable|string|max:500',
            'thumbnail' => 'nullable|image|max:5120',
            'duration' => 'nullable|integer|min:0|max:600',
        ]);

        $userId = $request->user()->id;

        $videoPath = $request->file('video')->store("reels/{$userId}", 'public');

        $thumbnailPath = null;
        if ($request->hasFile('thumbnail')) {
            $thumbnailPath = ImageCompressor::storeThumbnail($request->file('thumbnail'));
        }

        $reel = Reel::create([
            'user_id' => $userId,
            'video_path' => $videoPath,
            'thumbnail_path' => $thumbnailPath,
            'caption' => $request->input('caption'),
            'duration' => $request->input('duration'),
        ]);

        $reel->load('user:id,name,role');
        $this->decorate($reel, $userId);

        return response()->json([
            'message' => 'Reel uploaded',
            'reel' => $reel,
        ], 201);
    }

    public function destroy(Request $request, $id)
    {
        $reel = Reel::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        if ($reel->video_path) Storage::disk('public')->delete($reel->video_path);
        if ($reel->thumbnail_path) Storage::disk('public')->delete($reel->thumbnail_path);

        $reel->delete();

        return response()->json(['message' => 'Reel deleted']);
    }

    public function toggleLike(Request $request, $id)
    {
        $reel = Reel::findOrFail($id);
        $userId = $request->user()->id;

        $existing = ReelLike::where('reel_id', $reel->id)
            ->where('user_id', $userId)
            ->first();

        if ($existing) {
            $existing->delete();
            $reel->decrement('likes_count');
            $liked = false;
        } else {
            ReelLike::create(['reel_id' => $reel->id, 'user_id' => $userId]);
            $reel->increment('likes_count');
            $liked = true;

            // Notify the reel owner (not when liking your own reel).
            if ((int) $reel->user_id !== (int) $userId) {
                $actor = $request->user();
                $actor->loadMissing('profile');
                Notification::createFor(
                    (int) $reel->user_id,
                    'reel_liked',
                    "{$actor->name} liked your reel",
                    [
                        'sender_id' => $actor->id,
                        'sender_name' => $actor->name,
                        'sender_avatar' => optional($actor->profile)->avatar_url,
                        'reel_id' => $reel->id,
                    ]
                );
            }
        }

        return response()->json([
            'liked' => $liked,
            'likes_count' => $reel->fresh()->likes_count,
        ]);
    }

    public function toggleSave(Request $request, $id)
    {
        $reel = Reel::findOrFail($id);
        $userId = $request->user()->id;

        $existing = ReelSave::where('reel_id', $reel->id)
            ->where('user_id', $userId)
            ->first();

        if ($existing) {
            $existing->delete();
            $reel->decrement('saves_count');
            $saved = false;
        } else {
            ReelSave::create(['reel_id' => $reel->id, 'user_id' => $userId]);
            $reel->increment('saves_count');
            $saved = true;
        }

        return response()->json([
            'saved' => $saved,
            'saves_count' => $reel->fresh()->saves_count,
        ]);
    }

    public function listComments(Request $request, $id)
    {
        $reel = Reel::findOrFail($id);
        $userId = $request->user()?->id;

        $comments = ReelComment::with([
            'user:id,name,role',
            'user.profile',
        ])
            ->where('reel_id', $reel->id)
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        $comments->transform(function (ReelComment $c) use ($userId) {
            $c->is_mine = $userId && (int) $c->user_id === (int) $userId;
            return $c;
        });

        return response()->json($comments);
    }

    public function storeComment(Request $request, $id)
    {
        $reel = Reel::findOrFail($id);

        $data = $request->validate([
            'content' => 'required|string|max:500',
        ]);

        $comment = ReelComment::create([
            'reel_id' => $reel->id,
            'user_id' => $request->user()->id,
            'content' => $data['content'],
        ]);

        $reel->increment('comments_count');
        $comment->load(['user:id,name,role', 'user.profile']);
        $comment->is_mine = true;

        // Notify the reel owner (not when commenting on your own reel).
        if ((int) $reel->user_id !== (int) $request->user()->id) {
            $actor = $request->user();
            $actor->loadMissing('profile');
            Notification::createFor(
                (int) $reel->user_id,
                'reel_commented',
                "{$actor->name} commented on your reel",
                [
                    'sender_id' => $actor->id,
                    'sender_name' => $actor->name,
                    'sender_avatar' => optional($actor->profile)->avatar_url,
                    'reel_id' => $reel->id,
                ]
            );
        }

        return response()->json([
            'comment' => $comment,
            'comments_count' => $reel->fresh()->comments_count,
        ], 201);
    }

    public function destroyComment(Request $request, $id, $commentId)
    {
        $reel = Reel::findOrFail($id);

        $comment = ReelComment::where('id', $commentId)
            ->where('reel_id', $reel->id)
            ->firstOrFail();

        $userId = $request->user()->id;
        if ((int) $comment->user_id !== (int) $userId && (int) $reel->user_id !== (int) $userId) {
            return response()->json(['message' => 'Not allowed.'], 403);
        }

        $comment->delete();
        $reel->decrement('comments_count');

        return response()->json([
            'message' => 'Comment deleted',
            'comments_count' => $reel->fresh()->comments_count,
        ]);
    }
}
