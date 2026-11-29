<?php

namespace App\Services;

use App\Events\NotificationSent;
use App\Models\SegmaNotification;
use App\Models\User;
use App\Support\NotificationTypes;

/**
 * The one place in-app notifications are created. Respects each user's
 * notification settings: a type the user turned off is not stored and not
 * broadcast at all.
 */
class NotificationService
{
    /**
     * @return SegmaNotification|null  null when the user has turned this type off
     */
    public function send(int $userId, string $type, string $title, string $message, array $data = []): ?SegmaNotification
    {
        if (!$this->wants($userId, $type)) {
            return null;
        }

        $notification = SegmaNotification::create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'data' => $data,
        ]);

        broadcast(new NotificationSent($notification));

        return $notification;
    }

    public function wants(int $userId, string $type): bool
    {
        if (!NotificationTypes::canDisable($type)) {
            return true; // essential (or unknown) types always go out
        }

        $preferences = User::whereKey($userId)->value('notification_preferences');
        if (is_string($preferences)) {
            $preferences = json_decode($preferences, true);
        }

        return ($preferences[NotificationTypes::settingKey($type)] ?? true) !== false;
    }
}
