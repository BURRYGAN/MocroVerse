<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\Request;
use App\Events\MessageSent;

class MessageController extends Controller
{
    public function sendMessage(Request $request)
    {
        $request->validate([
            'receiver_id' => 'required|exists:users,id',
            'content' => 'nullable|string',
            'media_url' => 'nullable|string'
        ]);

        $message = Message::create([
            'sender_id' => $request->user()->id,
            'receiver_id' => $request->receiver_id,
            'content' => $request->content,
            'media_url' => $request->media_url
        ]);

        $message->load(['sender:id,name,role', 'sender.profile', 'receiver:id,name,role', 'receiver.profile']);

        broadcast(new MessageSent($message))->toOthers();

        return response()->json([
            'message' => 'Message sent',
            'data' => $message
        ]);
    }

    public function getConversation(Request $request, $userId)
    {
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
}
