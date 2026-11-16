<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Mail\WelcomeMail;
use App\Models\User;
use App\Services\ImageService;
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
            ->select('id', 'first_name', 'last_name', 'email', 'profile_img', 'google_id', 'facebook_id', 'is_pro', 'created_at')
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

    public function destroy(User $user)
    {

        if ($user->profile_img) {
            $this->imageService->deleteOldImage($user->profile_img);
        }

        $user->delete();

        return response()->json(null, 204); // 204 No Content
    }
}
