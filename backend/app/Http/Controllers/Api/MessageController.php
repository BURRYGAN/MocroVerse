<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use App\Models\Notification;
use Illuminate\Http\Request;
use App\Events\MessageSent;

class MessageController extends Controller
{
    public function sendMessage(Request $request)
    {
        $request->validate([
            'receiver_id' => 'required|exists:users,id',
            'content' => 'nullable|string',
            'media_url' => 'nullable|string',
            'type' => 'nullable|string|in:text,gif'
        ]);

        $message = Message::create([
            'sender_id' => $request->user()->id,
            'receiver_id' => $request->receiver_id,
            'content' => $request->content,
            'media_url' => $request->media_url,
            'type' => $request->input('type', 'text')
        ]);

        $message->load(['sender:id,name,role', 'sender.profile', 'receiver:id,name,role', 'receiver.profile']);

        broadcast(new MessageSent($message))->toOthers();

        $sender = $request->user();
        Notification::createFor(
            (int) $message->receiver_id,
            'new_message',
            "{$sender->name} sent you a message",
            [
                'sender_id' => $sender->id,
                'sender_name' => $sender->name,
                'sender_avatar' => optional($message->sender->profile)->avatar_url,
            ]
        );

        return response()->json([
            'message' => 'Message sent',
            'data' => $message
        ]);
    }

    public function getConversation(Request $request, $userId)
    {
        // Opening a conversation = reading it. Mark the peer's messages to me
        // as seen so the unread badge reflects reality.
        Message::where('sender_id', $userId)
            ->where('receiver_id', $request->user()->id)
            ->where('seen', false)
            ->update(['seen' => true]);

        $messages = Message::with(['sender:id,name,role', 'sender.profile', 'receiver:id,name,role', 'receiver.profile'])
            ->where(function ($q) use ($request, $userId) {
                $q->where('sender_id', $request->user()->id)
                  ->where('receiver_id', $userId);
            })->orWhere(function ($q) use ($request, $userId) {
                $q->where('sender_id', $userId)
                  ->where('receiver_id', $request->user()->id);
            })
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json($messages);
    }

    /**
     * Count of unread (unseen) messages addressed to the current user — used
     * by the sidebar Chat badge.
     */
    public function unreadCount(Request $request)
    {
        $count = Message::where('receiver_id', $request->user()->id)
            ->where('seen', false)
            ->count();

        return response()->json(['count' => $count]);
    }
}
