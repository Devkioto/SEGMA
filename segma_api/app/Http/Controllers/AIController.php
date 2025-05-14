<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use GuzzleHttp\Client;
use Illuminate\Support\Facades\Log;
use App\Models\Watch;

class AIController extends Controller
{
    public function ask(Request $request)
    {
        try {
            // Validate the request
            $validated = $request->validate([
                'question' => 'required|string|min:3'
            ]);

            Log::info('AI Controller - Received question: ' . $validated['question']);

            // First try to find a matching watch
            $watchData = $this->findWatchInQuestion($validated['question']);
            
            if ($watchData) {
                Log::info('Found matching watch: ' . $watchData['title']);
                return response()->json([
                    'answer' => $this->formatWatchResponse($watchData),
                    'is_watch' => true,
                    'watch_data' => $watchData
                ]);
            }

            Log::info('No matching watch found, querying AI...');

            $client = new Client([
                'timeout' => 60,
                'verify' => false // Only for development!
            ]);

            // Strong system prompt to focus only on watches
            $systemPrompt = "You are an expert watch assistant. You ONLY answer questions about watches, 
                            watch brands, watch models, watch history, watch maintenance, and watch-related topics. 
                            If asked about anything else, politely respond that you can only discuss watches. 
                            For watch models, provide technical specifications when available.";

            $response = $client->post('https://openrouter.ai/api/v1/chat/completions', [
                'json' => [
                    'model' => 'deepseek/deepseek-r1:free',
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => $systemPrompt
                        ],
                        [
                            'role' => 'user',
                            'content' => $validated['question']
                        ]
                    ]
                ],
                'headers' => [
                    'Authorization' => 'Bearer ' . env('OPENROUTER_API_KEY'),
                    'HTTP-Referer' => env('APP_URL'),
                    'X-Title' => env('APP_NAME', 'My AI App'),
                    'Content-Type' => 'application/json',
                ]
            ]);

            $data = json_decode($response->getBody(), true);

            return response()->json([
                'answer' => $data['choices'][0]['message']['content'],
                'is_watch' => false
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

    /**
     * Check if the question contains a watch from our database
     */
    private function findWatchInQuestion(string $question): ?array
    {
        // Get all watches from database
        $watches = Watch::with(['categories', 'case_materials'])->get();
        
        foreach ($watches as $watch) {
            // Check if question contains watch title or model reference
            if (stripos($question, $watch->title) !== false || 
                stripos($question, $watch->serial_number) !== false) {
                return $watch->toArray();
            }
            
            // Also check categories
            foreach ($watch->categories as $category) {
                if (stripos($question, $category->name) !== false) {
                    return $watch->toArray();
                }
            }
        }
        
        return null;
    }

    /**
     * Format the watch response with image and details
     */
    private function formatWatchResponse(array $watch): string
    {
        $response = '<div class="max-w-2xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">';
        
        // Header with title and subTitle (corrected from subtitle)
        $response .= '<div class="p-6 bg-gray-50 border-b">';
        $response .= '<h2 class="text-2xl font-bold text-gray-800">' . htmlspecialchars($watch['title'] ?? 'No title') . '</h2>';
        $response .= '<p class="text-gray-600 mt-1">' . htmlspecialchars($watch['subTitle'] ?? '') . '</p>'; // Fixed to subTitle
        $response .= '</div>';
        
        // Main image //! Does not work 
        if (!empty($watch['main_img'])) {
            $response .= '<div class="p-4 bg-white">';
            $response .= '<img src="' . htmlspecialchars($watch['main_img_url']) . '" alt="' . htmlspecialchars($watch['title'] ?? 'Watch image') . '" class="w-full h-auto rounded-lg shadow-sm">';
            $response .= '</div>';
        }
        
        // Price and basic info
        $response .= '<div class="px-6 py-4 flex flex-wrap justify-between items-center bg-gray-50">';
        $response .= '<span class="text-2xl font-bold" style="color: #' . htmlspecialchars($watch['color'] ?? '333') . '">$' . 
                    (isset($watch['price']) ? number_format($watch['price'], 2) : '0.00') . '</span>';
        $response .= '<div class="flex space-x-4 text-sm text-gray-600">';
        $response .= '<span><span class="font-semibold">Made in:</span> ' . htmlspecialchars($watch['made_in'] ?? 'N/A') . '</span>';
        $response .= '<span><span class="font-semibold">Warranty:</span> ' . htmlspecialchars($watch['warranty'] ?? 'N/A') . ' years</span>';
        $response .= '<span><span class="font-semibold">Stock:</span> ' . htmlspecialchars($watch['stock'] ?? '0') . '</span>';
        $response .= '</div>';
        $response .= '</div>';
        
        // Technical data
        if (!empty($watch['technical_data']) && is_array($watch['technical_data'])) {
            $response .= '<div class="px-6 py-4 border-t">';
            $response .= '<h3 class="text-lg font-semibold text-gray-800 mb-3">Technical Specifications</h3>';
            $response .= '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">';
            
            foreach ($watch['technical_data'] as $key => $value) {
                if (empty($value)) continue;
                $formattedKey = ucwords(str_replace('_', ' ', $key));
                $response .= '<div>';
                $response .= '<p class="text-sm font-medium text-gray-500">' . $formattedKey . '</p>';
                $response .= '<p class="text-gray-800">' . htmlspecialchars($value) . '</p>';
                $response .= '</div>';
            }
            
            $response .= '</div></div>';
        }
        
        // Case materials
        if (!empty($watch['case_materials'])) {
            $response .= '<div class="px-6 py-4 border-t bg-gray-50">';
            $response .= '<h3 class="text-lg font-semibold text-gray-800 mb-3">Case Materials</h3>';
            $response .= '<div class="flex flex-wrap gap-2">';
            
            foreach ($watch['case_materials'] as $material) {
                $formattedMaterial = ucwords(str_replace(['_', '-'], ' ', $material['material']));
                $response .= '<span class="px-3 py-1 bg-gray-200 text-gray-800 rounded-full text-sm">' . $formattedMaterial . '</span>';
            }
            
            $response .= '</div></div>';
        }
        
        // Description
        $response .= '<div class="px-6 py-4 border-t">';
        $response .= '<h3 class="text-lg font-semibold text-gray-800 mb-3">Description</h3>';
        $response .= '<p class="text-gray-700 whitespace-pre-line">' . nl2br(htmlspecialchars($watch['description'] ?? '')) . '</p>';
        $response .= '</div>';
        
        // Gallery
        if (!empty($watch['watch_images'])) {
            $response .= '<div class="px-6 py-4 border-t bg-gray-50">';
            $response .= '<h3 class="text-lg font-semibold text-gray-800 mb-3">Gallery</h3>';
            $response .= '<div class="grid grid-cols-2 md:grid-cols-3 gap-4">';
            
            foreach ($watch['watch_images'] as $image) {
                $response .= '<img src="' . htmlspecialchars($image) . '" alt="' . htmlspecialchars($watch['title'] ?? 'Watch image') . '" class="w-full h-32 object-cover rounded-lg shadow-sm">';
            }
            
            $response .= '</div></div>';
        }
        
        $response .= '</div>';
        return $response;
    }
}