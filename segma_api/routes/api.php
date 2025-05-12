<?php

use App\Http\Controllers\CaseMaterialController;
use App\Http\Controllers\CategorieController;
use App\Http\Controllers\WatchController;
use App\Models\Category;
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
            'profile_img' => $user->profile_img_url,
        ],
        'message' => 'Successfully logged in',
    ]);
}
);

Route::get('/watches', [WatchController::class, 'index']);
Route::post('/ask', [AIController::class, 'ask']);


Route::get('categories',[CategorieController::class, 'index']);
Route::get('case_materials',[CaseMaterialController::class, 'index']);

//! watch APIs
Route::post('/watches', [WatchController::class, 'store']);
Route::get('/watches/{id}', [WatchController::class, 'show']);
Route::put('/watches/{id}', [WatchController::class, 'update']); // ✅ Correct
Route::delete('/watches/{id}', [WatchController::class, 'destroy']);

