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

        if ($request->user()->id == $request->receiver_id) {
            return response()->json([
                'message' => 'You cannot send a friend request to yourself'
            ], 422);
        }

        $existing = Friend::where(function ($q) use ($request) {
            $q->where('sender_id', $request->user()->id)
              ->where('receiver_id', $request->receiver_id);
        })->orWhere(function ($q) use ($request) {
            $q->where('sender_id', $request->receiver_id)
              ->where('receiver_id', $request->user()->id);
        })->first();

        if ($existing) {
            return response()->json([
                'message' => 'Friend request already exists'
            ], 422);
        }

        $friend = Friend::create([
            'sender_id' => $request->user()->id,
            'receiver_id' => $request->receiver_id,
            'status' => 'pending'
        ]);

        return response()->json([
            'message' => 'Friend request sent',
            'friend' => $friend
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