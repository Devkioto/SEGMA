<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Mail\WelcomeMail;
use App\Models\User;
use App\Services\AdminActivityLogger;
use App\Services\ImageService;
use App\Services\NotificationService;
use Illuminate\Contracts\Cache\Store;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\ImageManager;

class UserController extends Controller
{

    public function __construct(private ImageService $imageService)
    {
        //
    }

    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => 'sometimes|nullable|string|max:200',
            'membership' => 'sometimes|nullable|in:pro,standard',
            'page' => 'sometimes|integer|min:1',
            'limit' => 'sometimes|integer|min:1|max:100',
        ]);
        $limit = (int)($filters['limit'] ?? 50);
        $users = User::query()
            ->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'bidding_limit', 'created_at')
            ->with('latestIdentityVerification')
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($searchQuery) use ($search) {
                    $searchQuery
                        ->where('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($filters['membership'] ?? null, fn($query, $membership) =>
                $query->where('is_pro', $membership === 'pro')
            )
            ->latest()
            ->paginate($limit)
            ->withQueryString();
        $users->getCollection()->transform(function (User $u) {
            $u->setAttribute('identity_status', $u->latestIdentityVerification?->status ?? 'none');
            $u->unsetRelation('latestIdentityVerification');
            return $u;
        });
        return response()->json($users);
    }

    // fun to get users if needed

    public function store(StoreUserRequest $request)
    {
        $attributes = $request->validated();

        if ($request->hasFile('profile_img')) {
            $file = $request->file('profile_img');
            $attributes['profile_img'] = $this->imageService->uploadAndConvertToWebp($file);
        }

        $user = User::create($attributes);

        // send email with queue <!> corse laravel
        Mail::to($user->email)->queue(new WelcomeMail($user));

        return response()->json(['message' => 'User registered successfully!', 'user' => $user], 201);
    }

    public function update(StoreUserRequest $request, User $user)
    {

        $attributes = $request->validated();

        if ($request->hasFile('profile_img')) {
            if ($user->profile_img) {
                $this->imageService->deleteOldImage($user->profile_img);
            }
            $file = $request->file('profile_img');
            $attributes['profile_img'] = $this->imageService->uploadAndConvertToWebp($file);
        }

        $user->update($attributes);

        return response()->json(['message' => 'User updated successfully!', 'user' => $user], 200);
    }

    /**
     * Admin: give or remove a user's PRO membership (only PRO members can bid).
     * The user is notified in real time and the change is logged.
     */
    public function setPro(Request $request, User $user, NotificationService $notifications, AdminActivityLogger $activityLogger)
    {
        $validated = $request->validate(['is_pro' => 'required|boolean']);
        $isPro = (bool) $validated['is_pro'];

        if ((bool) $user->is_pro === $isPro) {
            return response()->json([
                'message' => $isPro ? 'This user is already PRO.' : 'This user is not PRO.',
                'user' => $user->only('id', 'first_name', 'last_name', 'email', 'is_pro'),
            ]);
        }

        $user->update(['is_pro' => $isPro]);

        $notifications->send(
            $user->id,
            $isPro ? 'pro_activated' : 'pro_revoked',
            $isPro ? '⭐ Welcome to SEGMA Pro!' : 'SEGMA Pro membership ended',
            $isPro
                ? 'Your PRO membership is now active. You can now bid in live auctions and chat.'
                : 'Your PRO membership was removed. Contact SEGMA if you think this is a mistake.',
            ['granted_by_admin' => true, 'is_pro' => $isPro]
        );

        $name = trim($user->first_name . ' ' . $user->last_name) ?: $user->email;
        $activityLogger->record(
            $request->user(),
            $isPro ? 'user.pro_granted' : 'user.pro_revoked',
            'user',
            (int) $user->id,
            $name,
            ($isPro ? 'Gave PRO membership to ' : 'Removed PRO membership from ') . "{$name}."
        );

        return response()->json([
            'message' => $isPro ? 'PRO membership given.' : 'PRO membership removed.',
            'user' => $user->only('id', 'first_name', 'last_name', 'email', 'is_pro'),
        ]);
    }

    /**
     * Admin: the most this user may bid on one auction (null = cannot bid yet).
     */
    public function setBiddingLimit(Request $request, User $user, NotificationService $notifications, AdminActivityLogger $activityLogger)
    {
        $validated = $request->validate(['bidding_limit' => 'present|nullable|numeric|min:0|max:9999999999']);
        $limit = $validated['bidding_limit'] === null ? null : round((float) $validated['bidding_limit'], 2);

        $user->forceFill(['bidding_limit' => $limit])->save();

        $notifications->send(
            $user->id,
            'identity_update',
            'Bidding limit updated',
            $limit ? 'You can now bid up to $' . number_format($limit, 2) . ' per auction.' : 'Your bidding limit was removed. Contact SEGMA for details.',
            ['bidding_limit' => $limit]
        );

        $name = trim($user->first_name . ' ' . $user->last_name) ?: $user->email;
        $activityLogger->record(
            $request->user(),
            'user.bidding_limit',
            'user',
            (int) $user->id,
            $name,
            $limit ? "Set the bidding limit of {$name} to $" . number_format($limit, 2) . '.' : "Removed the bidding limit of {$name}."
        );

        return response()->json([
            'message' => 'Bidding limit saved.',
            'user' => ['id' => $user->id, 'bidding_limit' => $limit],
        ]);
    }

    public function destroy(User $user)
    {
        // Identity documents are private files: remove them with the account
        foreach ($user->identityVerifications as $verification) {
            $verification->deleteFiles();
        }


        if ($user->profile_img) {
            $this->imageService->deleteOldImage($user->profile_img);
        }

        $user->delete();

        return response()->json(null, 204); // 204 No Content
    }
}
