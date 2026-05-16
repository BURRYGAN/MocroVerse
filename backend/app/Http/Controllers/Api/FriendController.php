<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Friend;
use App\Models\User;
use Illuminate\Http\Request;

class FriendController extends Controller
{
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

        return response()->json([
            'message' => 'Friend request sent',
            'friend' => $friend,
        ]);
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
}