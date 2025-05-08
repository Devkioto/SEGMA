<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use GuzzleHttp\Client;
use Illuminate\Support\Facades\Log;

class AIController extends Controller
{
    public function ask(Request $request)
    {
        try {
            // Validate the request
            $validated = $request->validate([
                'question' => 'required|string|min:3'
            ]);

            $client = new Client([
                'timeout' => 30.0, // 30 second timeout
                'verify' => false // Only for development!
            ]);

            $response = $client->post('https://openrouter.ai/api/v1/chat/completions', [
                'json' => [
                    'model' => 'deepseek/deepseek-r1:free',
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'You are a helpful assistant.'
                        ],
                        [
                            'role' => 'user',
                            'content' => $validated['question']
                        ]
                    ]
                ],
                'headers' => [
                    'Authorization' => 'Bearer ' . env('OPENROUTER_API_KEY'),
                    'HTTP-Referer' => env('APP_URL'), // Required by OpenRouter
                    'X-Title' => env('APP_NAME', 'My AI App'), // Required by OpenRouter
                    'Content-Type' => 'application/json',
                ]
            ]);

            $data = json_decode($response->getBody(), true);

            return response()->json([
                'answer' => $data['choices'][0]['message']['content']
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => 'Validation error',
                'messages' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('AI Controller Error: ' . $e->getMessage());
            return response()->json([
                'error' => 'Server error',
                'message' => env('APP_DEBUG') ? $e->getMessage() : 'Something went wrong'
            ], 500);
        }
    }
}