<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * The signed-in user's own account: personal details, photo and password.
 */
class AccountController extends Controller
{
    public const TITLES = ['Mr', 'Mrs', 'Ms', 'Dr'];
    public const LANGUAGES = ['en', 'fr', 'ar', 'es'];

    public function __construct(private ImageService $imageService)
    {
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'title' => ['nullable', Rule::in(self::TITLES)],
            'first_name' => ['required', 'string', 'max:60'],
            'last_name' => ['nullable', 'string', 'max:60'],
            'birth_date' => ['nullable', 'date', 'before:-13 years', 'after:1900-01-01'],
            'country_region' => ['nullable', 'string', 'max:80'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^\+?[0-9 ()\-.]{6,30}$/'],
            'language' => ['nullable', Rule::in(self::LANGUAGES)],
        ], [
            'birth_date.before' => 'You must be at least 13 years old.',
            'phone.regex' => 'Enter a valid phone number, digits only with an optional + at the start.',
        ]);

        $data['language'] = $data['language'] ?? 'en';

        $user = $request->user();
        $user->fill($data)->save();

        return response()->json(new UserResource($user->fresh()));
    }

    public function updateAvatar(Request $request)
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $user = $request->user();
        $old = $user->profile_img;
        $path = $this->imageService->uploadCoverWebp($request->file('avatar'), 'users/images', 512);

        // A social login keeps its photo URL in the same column: switch to the upload
        $user->forceFill(['profile_img' => $path])->save();
        if ($old && ! str_starts_with((string) $old, 'http') && $old !== 'default_profile_img.png') {
            $this->imageService->deleteOldImage($old);
        }

        // Uploaded photos win over the Google/Facebook one from now on
        return response()->json(new UserResource($user->fresh()));
    }

    public function updatePassword(Request $request)
    {
        $user = $request->user();
        $hasPassword = ! empty($user->password);

        $request->validate([
            'current_password' => $hasPassword ? ['required', 'string'] : ['nullable'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        if ($hasPassword && ! Hash::check($request->input('current_password'), $user->password)) {
            return response()->json([
                'message' => 'Your current password is not correct.',
                'errors' => ['current_password' => ['Your current password is not correct.']],
            ], 422);
        }

        $user->forceFill(['password' => $request->input('password')])->save();

        return response()->json(['message' => $hasPassword ? 'Password changed.' : 'Password set.']);
    }
}
