<?php

namespace App\Http\Controllers;

use App\Models\AdminActivity;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class AdminActivityController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'search' => 'sometimes|nullable|string|max:200',
            'action' => 'sometimes|nullable|in:watch.created,watch.updated,watch.deleted,order.fulfillment_updated,post.deleted,comment.deleted',
            'page' => 'sometimes|integer|min:1',
        ]);

        $activities = AdminActivity::query()
            ->with('actor:id,first_name,last_name,email')
            ->when($validated['action'] ?? null, fn (Builder $query, $action) => $query->where('action', $action))
            ->when($validated['search'] ?? null, function (Builder $query, $search) {
                $query->where(function (Builder $searchQuery) use ($search) {
                    $searchQuery
                        ->where('description', 'like', "%{$search}%")
                        ->orWhere('subject_label', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(25)
            ->withQueryString();

        return response()->json($activities);
    }
}
