<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AIController;

Route::middleware(['auth:sanctum'])->get('/user', function (Request $request) {
    $user = $request->user();
    return response()->json([
        'user' => [
            'id' => $user->id,
            'first_name' => $user->first_name,
            'email' => $user->email,
            'profile_img' => $user->profile_img,
        ],
        'message' => 'Successfully logged in',
    ]);
}
);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/watches', [App\Http\Controllers\WatchController::class, 'index']);
    Route::get('/watches/{id}', [App\Http\Controllers\WatchController::class, 'show']);
});
Route::post('/ask', [AIController::class, 'ask']);


Route::apiResource('watches', WatchController::class);
Route::get('watches-exclusive', [WatchController::class, 'exclusive']);