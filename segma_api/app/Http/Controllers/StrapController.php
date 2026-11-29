<?php

namespace App\Http\Controllers;

use App\Models\Strap;
use App\Services\AdminActivityLogger;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Admin: the strap library. Each strap is added once and linked to
 * compatible watches from the watch form.
 */
class StrapController extends Controller
{
    public function __construct(
        private ImageService $imageService,
        private AdminActivityLogger $activityLogger
    ) {
    }

    private function rules(bool $creating): array
    {
        return [
            'name' => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
            'reference' => 'nullable|string|max:100',
            'material' => ['required', Rule::in(Strap::MATERIALS)],
            'color_name' => 'nullable|string|max:50',
            'color_hex' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'clasp' => ['nullable', Rule::in(Strap::CLASPS)],
            'image' => ($creating ? 'required' : 'nullable') . '|file|image|max:8192',
        ];
    }

    private function present(Strap $strap): array
    {
        return [
            'id' => $strap->id,
            'name' => $strap->name,
            'description' => $strap->description,
            'reference' => $strap->reference,
            'material' => $strap->material,
            'color_name' => $strap->color_name,
            'color_hex' => $strap->color_hex,
            'clasp' => $strap->clasp,
            'image' => $strap->image_url,
            'watches_count' => $strap->watches_count ?? $strap->watches()->count(),
        ];
    }

    public function index()
    {
        return Strap::withCount('watches')->orderBy('name')->get()->map(fn (Strap $s) => $this->present($s));
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules(true));
        $validated['image'] = $this->imageService->uploadAndFitWebp($request->file('image'), 'straps/images', 900, 1400);

        $strap = Strap::create($validated);
        $this->activityLogger->record($request->user(), 'strap.created', 'strap', (int) $strap->id, $strap->name, "Added strap \"{$strap->name}\".");

        return response()->json($this->present($strap), 201);
    }

    public function update(Request $request, Strap $strap)
    {
        $validated = $request->validate($this->rules(false));

        if ($request->hasFile('image')) {
            $old = $strap->image;
            $validated['image'] = $this->imageService->uploadAndFitWebp($request->file('image'), 'straps/images', 900, 1400);
            if ($old) {
                $this->imageService->deleteOldImage($old);
            }
        } else {
            unset($validated['image']);
        }

        $strap->update($validated);
        $this->activityLogger->record($request->user(), 'strap.updated', 'strap', (int) $strap->id, $strap->name, "Updated strap \"{$strap->name}\".");

        return response()->json($this->present($strap->fresh()));
    }

    public function destroy(Request $request, Strap $strap)
    {
        $count = $strap->watches()->count();
        if ($count > 0) {
            return response()->json([
                'message' => "This strap is linked to {$count} watch" . ($count === 1 ? '' : 'es') . '. Unlink it from them first.',
            ], 409);
        }

        $image = $strap->image;
        $name = $strap->name;
        $id = (int) $strap->id;
        $strap->delete();
        if ($image) {
            $this->imageService->deleteOldImage($image);
        }
        $this->activityLogger->record($request->user(), 'strap.deleted', 'strap', $id, $name, "Deleted strap \"{$name}\".");

        return response()->noContent();
    }
}
