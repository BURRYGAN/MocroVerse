<?php

namespace App\Events;

use App\Models\Message;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Queue\SerializesModels;

class MessageSent implements ShouldBroadcast
{
    use InteractsWithSockets, SerializesModels;

    public Message $message;

    public function __construct(Message $message)
    {
        // Eager-load the sender (+ profile for avatar) so the broadcast
        // payload carries everything the frontend needs to render the bubble
        // without an extra round-trip.
        $message->loadMissing(['sender:id,name,role', 'sender.profile']);
        $this->message = $message;
    }

    public function broadcastOn(): PrivateChannel
    {
        return new PrivateChannel('chat.' . $this->message->receiver_id);
    }

    public function broadcastAs(): string
    {
        return 'MessageSent';
    }

    public function broadcastWith(): array
    {
        $m = $this->message;
        return [
            'id' => $m->id,
            'content' => $m->content,
            'type' => $m->type,
            'sender_id' => $m->sender_id,
            'receiver_id' => $m->receiver_id,
            'created_at' => $m->created_at,
            'sender' => $m->sender,
            // Back-compat: existing Chat.jsx reads e.message — keep that key
            // alive so an older client doesn't break during deploys.
            'message' => $m,
        ];
    }
}
