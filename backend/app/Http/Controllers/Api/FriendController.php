<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Friend;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Http\Request;

class FriendController extends Controller
{
    /** Structured sender info reused across friend notifications. */
    private function senderPayload(User $user): array
    {
        $user->loadMissing('profile');
        return [
            'sender_id' => $user->id,
            'sender_name' => $user->name,
            'sender_avatar' => optional($user->profile)->avatar_url,
        ];
    }

    public function sendRequest(Request $request)
    {
        $request->validate([
            'receiver_id' => 'required|exists:users,id'
        ]);

        $userId = (int) $request->user()->id;
        $receiverId = (int) $request->receiver_id;

        if ($userId === $receiverId) {
            return response()->json([
                'message' => 'You cannot send a friend request to yourself'
            ], 422);
        }

        // Any relationship row between the two users, in either direction.
        $existing = Friend::where(function ($q) use ($userId, $receiverId) {
            $q->where('sender_id', $userId)->where('receiver_id', $receiverId);
        })->orWhere(function ($q) use ($userId, $receiverId) {
            $q->where('sender_id', $receiverId)->where('receiver_id', $userId);
        })->first();

        if ($existing) {
            // Already friends — nothing to do.
            if ($existing->status === 'accepted') {
                return response()->json([
                    'message' => 'You are already friends with this player.'
                ], 422);
            }

            // A request is still pending.
            if ($existing->status === 'pending') {
                $mineToThem = (int) $existing->sender_id === $userId;
                return response()->json([
                    'message' => $mineToThem
                        ? 'Your friend request to this player is still pending.'
                        : 'This player already sent you a friend request — accept it from your Pending tab.',
                ], 422);
            }

            // status === 'rejected' — a previous request was declined.
            // Re-open that same row as a fresh pending request from the
            // current user instead of leaving it stuck and invisible.
            $existing->update([
                'sender_id' => $userId,
                'receiver_id' => $receiverId,
                'status' => 'pending',
            ]);
            $existing->load(['sender:id,name,role', 'sender.profile']);

            $this->notifyRequestSent($request->user(), $receiverId);

            return response()->json([
                'message' => 'Friend request sent',
                'friend' => $existing,
            ]);
        }

        $friend = Friend::create([
            'sender_id' => $userId,
            'receiver_id' => $receiverId,
            'status' => 'pending',
        ]);
        $friend->load(['sender:id,name,role', 'sender.profile']);

        $this->notifyRequestSent($request->user(), $receiverId);

        return response()->json([
            'message' => 'Friend request sent',
            'friend' => $friend,
        ]);
    }

    private function notifyRequestSent(User $sender, int $receiverId): void
    {
        Notification::createFor(
            $receiverId,
            'friend_request',
            "{$sender->name} sent you a friend request",
            $this->senderPayload($sender)
        );
    }

    public function respondRequest(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:accepted,rejected'
        ]);

        $friend = Friend::where('id', $id)
            ->where('receiver_id', $request->user()->id)
            ->firstOrFail();

        $friend->update([
            'status' => $request->status
        ]);

        // Tell the original requester their request was accepted.
        if ($request->status === 'accepted') {
            $accepter = $request->user();
            Notification::createFor(
                (int) $friend->sender_id,
                'friend_accepted',
                "{$accepter->name} accepted your friend request",
                $this->senderPayload($accepter)
            );
        }

        return response()->json([
            'message' => 'Friend request updated',
            'friend' => $friend
        ]);
    }

    public function listFriends(Request $request)
    {
        $friends = Friend::with([
            'sender:id,name,role',
            'sender.profile',
            'receiver:id,name,role',
            'receiver.profile',
        ])
            ->where('status', 'accepted')
            ->where(function ($q) use ($request) {
                $q->where('sender_id', $request->user()->id)
                  ->orWhere('receiver_id', $request->user()->id);
            })
            ->get();

        return response()->json($friends);
    }

    public function pendingRequests(Request $request)
    {
        $requests = Friend::with(['sender:id,name,role', 'sender.profile'])
            ->where('receiver_id', $request->user()->id)
            ->where('status', 'pending')
            ->get();

        return response()->json($requests);
    }

    /** Count of incoming pending friend requests — used by the sidebar badge. */
    public function pendingCount(Request $request)
    {
        $count = Friend::where('receiver_id', $request->user()->id)
            ->where('status', 'pending')
            ->count();

        return response()->json(['count' => $count]);
    }

    /**
     * Remove a friendship (or cancel a request). The authenticated user must
     * be one of the two parties on the row.
     */
    public function removeFriend(Request $request, $id)
    {
        $userId = (int) $request->user()->id;

        $friend = Friend::where('id', $id)
            ->where(function ($q) use ($userId) {
                $q->where('sender_id', $userId)
                  ->orWhere('receiver_id', $userId);
            })
            ->firstOrFail();

        $friend->delete();

        return response()->json([
            'message' => 'Friend removed',
        ]);
    }

    /**
     * Count of the authenticated user's accepted friends who have been
     * active within the last 10 minutes (drives the navbar online pill).
     */
    public function onlineFriends(Request $request)
    {
        $userId = (int) $request->user()->id;

        // Resolve the "other side" of every accepted friendship.
        $friendIds = Friend::where('status', 'accepted')
            ->where(function ($q) use ($userId) {
                $q->where('sender_id', $userId)
                  ->orWhere('receiver_id', $userId);
            })
            ->get(['sender_id', 'receiver_id'])
            ->map(fn ($f) => (int) $f->sender_id === $userId
                ? (int) $f->receiver_id
                : (int) $f->sender_id)
            ->unique()
            ->values();

        $onlineCount = $friendIds->isEmpty()
            ? 0
            : User::whereIn('id', $friendIds)
                ->where('last_seen', '>=', now()->subMinutes(10))
                ->count();

        return response()->json(['online_count' => $onlineCount]);
    }
}