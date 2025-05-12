<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUserRequest;
use App\Mail\WelcomeMail;
use App\Models\User;
use App\Services\ImageService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;

use Illuminate\Support\Facades\Auth;

use Illuminate\Support\Facades\Mail;


class RegisteredUserController extends Controller
{
    public function __construct(private ImageService $imageService)
    {
        //
    }
    /**
     * Handle an incoming registration request.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function store(StoreUserRequest $request): JsonResponse
    {

        $attributes = $request->validated();

        if ($request->hasFile('profile_img')) {
            $attributes['profile_img'] = $this->imageService->uploadAndConvertToWebp(
                file:$request->file('profile_img'),
                width: 512,
                height: 512,
                quality: 80
            );
        }

        $user = User::create($attributes);

        event(new Registered($user));

        Mail::to($user->email)->queue(new WelcomeMail($user));

        Auth::login($user);

        return response()->json(['user' => [
            'id' => $user->id,
            'first_name' => $user->first_name,
            'email' => $user->email,
            'profile_img' => $user->profile_img_url,
        ], 'message' => 'User created and logged in successfully.'], 200);
    }
}
