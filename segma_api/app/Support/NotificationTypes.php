<?php

namespace App\Support;

/**
 * Every in-app notification type, as shown in the user's notification settings.
 * "essential" types (money, orders, membership) cannot be turned off.
 */
final class NotificationTypes
{
    public const ALL = [
        'post_comment' => [
            'label' => 'Comments on my posts',
            'description' => 'Someone comments on one of your community posts.',
            'group' => 'Community',
            'essential' => false,
        ],
        'comment_reply' => [
            'label' => 'Replies to my comments',
            'description' => 'Someone replies to a comment you wrote.',
            'group' => 'Community',
            'essential' => false,
        ],
        'post_like' => [
            'label' => 'Likes on my posts',
            'description' => 'Someone likes one of your community posts.',
            'group' => 'Community',
            'essential' => false,
        ],
        'outbid' => [
            'label' => 'Outbid alerts',
            'description' => 'Someone places a higher bid on an auction you were leading.',
            'group' => 'Auctions',
            'essential' => false,
        ],
        'auction_won' => [
            'label' => 'Auctions I win',
            'description' => 'You win an auction.',
            'group' => 'Auctions',
            'essential' => true,
        ],
        'order_updated' => [
            'label' => 'Order updates',
            'description' => 'Your order is shipped, delivered or cancelled.',
            'group' => 'Orders & account',
            'essential' => true,
        ],
        'auction_result' => [
            'label' => 'Auction results (admin)',
            'description' => 'An auction ended: who won and for how much.',
            'group' => 'Auctions',
            'essential' => true,
            'admin_only' => true, // hidden from other users' settings
        ],
        'bid_cancelled' => [
            'label' => 'Cancelled bids',
            'description' => 'SEGMA cancelled one of your bids.',
            'group' => 'Auctions',
            'essential' => true,
        ],
        'identity_update' => [
            'label' => 'Identity verification',
            'description' => 'Your ID check was approved or needs to be sent again.',
            'group' => 'Orders & account',
            'essential' => true,
        ],
        'new_order' => [
            'label' => 'New orders (admin)',
            'description' => 'A customer paid for an order.',
            'group' => 'Orders & account',
            'essential' => true,
            'admin_only' => true,
        ],
        'identity_submitted' => [
            'label' => 'New identity checks (admin)',
            'description' => 'A user sent their ID card or passport for review.',
            'group' => 'Orders & account',
            'essential' => true,
            'admin_only' => true,
        ],
        'listing_update' => [
            'label' => 'My watches for sale',
            'description' => 'Your listing is approved, needs changes or is sold.',
            'group' => 'Orders & account',
            'essential' => true,
        ],
        'listing_submitted' => [
            'label' => 'Member listings to review (admin)',
            'description' => 'A member listed a watch for sale.',
            'group' => 'Orders & account',
            'essential' => true,
            'admin_only' => true,
        ],
        'pro_activated' => [
            'label' => 'Membership & billing',
            'description' => 'Changes to your SEGMA Pro membership.',
            'group' => 'Orders & account',
            'essential' => true,
        ],
    ];

    /** Types that share another type's setting. */
    private const ALIASES = [
        'pro_revoked' => 'pro_activated', // both are "Membership & billing"
    ];

    public static function settingKey(string $type): string
    {
        return self::ALIASES[$type] ?? $type;
    }

    public static function canDisable(string $type): bool
    {
        $key = self::settingKey($type);
        return isset(self::ALL[$key]) && !self::ALL[$key]['essential'];
    }

    /** Keys a user may switch off. */
    public static function optional(): array
    {
        return array_keys(array_filter(self::ALL, fn ($t) => !$t['essential']));
    }

    /** All types (including aliases) that a filter on $key should match. */
    public static function typesFor(string $key): array
    {
        return array_merge([$key], array_keys(array_filter(self::ALIASES, fn ($target) => $target === $key)));
    }
}
