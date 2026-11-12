<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class HealthController extends Controller
{
    public function __invoke(Request $request)
    {
        $status = 'ok';
        $checks = [];

        try {
            DB::connection()->getPdo();
            $checks['database'] = 'connected';
        } catch (\Exception $e) {
            $status = 'degraded';
            $checks['database'] = 'error: ' . $e->getMessage();
        }

        return response()->json([
            'status' => $status,
            'version' => app()->version(),
            'timestamp' => now()->toIso8601String(),
            'checks' => $checks,
        ]);
    }
}
