<?php

namespace App\Http\Controllers;

use App\Models\SegmaNotification;
use App\Support\NotificationTypes;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class NotificationController extends Controller
{
    /**
     * Latest notifications for the header bell (default 3, max 50) and the
     * total unread count.
     */
    public function index(Request $request)
    {
        $limit = min(max((int) $request->input('limit', 3), 1), 50);
        $userId = $request->user()->id;

        $notifications = SegmaNotification::where('user_id', $userId)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();

        return response()->json([
            'notifications' => $notifications,
            'unread_count' => SegmaNotification::where('user_id', $userId)->whereNull('read_at')->count(),
        ]);
    }

    /**
     * Full, paginated history for the Notifications page.
     * Filters: status=unread, type=<setting key>.
     */
    public function history(Request $request)
    {
        $filters = $request->validate([
            'status' => 'sometimes|nullable|in:unread',
            'type' => ['sometimes', 'nullable', Rule::in(array_keys(NotificationTypes::ALL))],
            'page' => 'sometimes|integer|min:1',
        ]);
        $userId = $request->user()->id;

        $page = SegmaNotification::where('user_id', $userId)
            ->when(($filters['status'] ?? null) === 'unread', fn ($q) => $q->whereNull('read_at'))
            ->when($filters['type'] ?? null, fn ($q, $type) => $q->whereIn('type', NotificationTypes::typesFor($type)))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20);

        return response()->json([
            'notifications' => $page->items(),
            'current_page' => $page->currentPage(),
            'last_page' => $page->lastPage(),
            'total' => $page->total(),
            'unread_count' => SegmaNotification::where('user_id', $userId)->whereNull('read_at')->count(),
        ]);
    }

    /**
     * Mark a single notification as read.
     */
    public function markRead(Request $request, $id)
    {
        $notification = SegmaNotification::where('user_id', $request->user()->id)
            ->findOrFail($id);

        $notification->markAsRead();

        return response()->json(['status' => 'ok']);
    }

    /**
     * Mark all of the user's notifications as read.
     */
    public function markAllRead(Request $request)
    {
        SegmaNotification::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(['status' => 'ok']);
    }

    /**
     * Delete one of the user's own notifications.
     */
    public function destroy(Request $request, $id)
    {
        SegmaNotification::where('user_id', $request->user()->id)
            ->findOrFail($id)
            ->delete();

        return response()->noContent();
    }

    /**
     * The user's notification settings: every type, whether it is on, and
     * whether it can be turned off.
     */
    public function preferences(Request $request)
    {
        return response()->json(['types' => $this->describePreferences($request->user()->notification_preferences ?? [], $request->user())]);
    }

    /**
     * Update settings, e.g. {"preferences": {"post_like": false}}.
     * Essential types cannot be turned off and are ignored.
     */
    public function updatePreferences(Request $request)
    {
        $optional = NotificationTypes::optional();
        $validated = $request->validate([
            'preferences' => 'required|array',
            'preferences.*' => 'boolean',
        ]);

        $current = $request->user()->notification_preferences ?? [];
        foreach ($validated['preferences'] as $key => $enabled) {
            if (in_array($key, $optional, true)) {
                $current[$key] = (bool) $enabled;
            }
        }

        $request->user()->update(['notification_preferences' => $current]);

        return response()->json(['types' => $this->describePreferences($current, $request->user())]);
    }

    private function describePreferences(array $preferences, $user): array
    {
        $isAdmin = \App\Models\Admin::where('email', $user->email)->exists();

        return collect(NotificationTypes::ALL)
            ->reject(fn ($meta) => ($meta['admin_only'] ?? false) && !$isAdmin) // admin-only types hidden from others
            ->map(fn ($meta, $key) => [
            'key' => $key,
            'label' => $meta['label'],
            'description' => $meta['description'],
            'group' => $meta['group'],
            'essential' => $meta['essential'],
            'enabled' => $meta['essential'] ? true : (($preferences[$key] ?? true) !== false),
        ])->values()->all();
    }
}
