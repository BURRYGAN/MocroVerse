<?php

use Illuminate\Support\Facades\Broadcast;

/*
 * Default Sanctum-friendly user channel left in place for any future presence
 * features (e.g. read receipts) tied to the User model.
 */
Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

/*
 * Chat channel — only the addressee may subscribe to their own inbox.
 * MessageSent broadcasts on PrivateChannel('chat.' . $receiverId).
 */
Broadcast::channel('chat.{userId}', function ($user, $userId) {
    return (int) $user->id === (int) $userId;
});
