<?php

use App\Http\Controllers\CaseMaterialController;
use App\Http\Controllers\CategorieController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\WatchController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AIController;
use App\Http\Controllers\CartController;

Route::middleware(['auth:sanctum'])->get(
    '/user',
    function (Request $request) {
        $user = $request->user();
        return response()->json([
            'user' => [
                'id' => $user->id,
                'first_name' => $user->first_name,
                'email' => $user->email,
                'profile_img' => $user->profile_img_url,
            ],
            'message' => 'Successfully logged in',
        ]);
    }
);

Route::get('/watches', [WatchController::class, 'index']);
Route::get('/watches/{id}', [WatchController::class, 'show']);
Route::post('/ask', [AIController::class, 'ask']);


Route::get('categories', [CategorieController::class, 'index']);
Route::get('case_materials', [CaseMaterialController::class, 'index']);
Route::post('case_materials', [CaseMaterialController::class, 'store']);
Route::post('/watches', [WatchController::class, 'store']);
Route::get('/watches/{id}', [WatchController::class, 'show']);
Route::put('/watches/{id}', [WatchController::class, 'update']); 
Route::delete('/watches/{id}', [WatchController::class, 'destroy']);
Route::post('/cart/verify',[CartController::class,'verify']);

//* post routes

// Public routes
Route::get('/posts', [PostController::class, 'index']);

// Protected routes (require auth)
Route::middleware('auth:sanctum')->group(function () {
    // Posts
    Route::post('/posts', [PostController::class, 'store']);
    Route::post('/posts/{post}/like', [PostController::class, 'like']);

    // Comments
    // Route::post('/posts/{post}/comments', [PostCommentController::class, 'store']);
});

