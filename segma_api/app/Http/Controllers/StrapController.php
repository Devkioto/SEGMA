<?php

namespace App\Http\Controllers;

use App\Models\Strap;
use App\Services\AdminActivityLogger;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Admin: the strap library. Each strap is added once and linked to
 * compatible watches from the watch form.
 *
 * Photos: a single strap photo, and/or the two pieces (upper and lower with
 * the holes) on the same transparent canvas as the "watch without strap"
 * image, which lets the site assemble watch + strap automatically.
 */
class StrapController extends Controller
{
    /** Uploaded photo fields => storage folder */
    private const IMAGE_FIELDS = ['image', 'image_upper', 'image_lower'];

    public function __construct(
        private ImageService $imageService,
        private AdminActivityLogger $activityLogger
    ) {
    }

    private function rules(): array
    {
        return [
            'name' => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
            'reference' => 'nullable|string|max:100',
            'material' => ['required', Rule::in(Strap::MATERIALS)],
            'color_name' => 'nullable|string|max:50',
            'color_hex' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'clasp' => ['nullable', Rule::in(Strap::CLASPS)],
            'image' => 'nullable|file|image|max:8192',
            'image_upper' => 'nullable|file|image|max:8192',
            'image_lower' => 'nullable|file|image|max:8192',
            'remove_image' => 'nullable|boolean',
            'remove_pieces' => 'nullable|boolean',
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
            'image_upper' => $strap->image_upper_url,
            'image_lower' => $strap->image_lower_url,
            'watches_count' => $strap->watches_count ?? $strap->watches()->count(),
        ];
    }

    /** A strap needs a photo: the single photo, or both pieces. */
    private function ensureHasPhoto(?string $image, ?string $upper, ?string $lower): void
    {
        if ($upper xor $lower) {
            throw ValidationException::withMessages([
                $upper ? 'image_lower' : 'image_upper' => 'Add both pieces (upper and lower), or neither.',
            ]);
        }
        if (!$image && !($upper && $lower)) {
            throw ValidationException::withMessages([
                'image' => 'Add a strap photo, or both pieces (upper and lower).',
            ]);
        }
    }

    private function upload(Request $request, string $field): ?string
    {
        return $request->hasFile($field)
            ? $this->imageService->uploadAndFitWebp($request->file($field), 'straps/images', 1200, 1800)
            : null;
    }

    public function index()
    {
        return Strap::withCount('watches')->orderBy('name')->get()->map(fn (Strap $s) => $this->present($s));
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());
        $this->ensureHasPhoto(
            $request->hasFile('image') ? 'new' : null,
            $request->hasFile('image_upper') ? 'new' : null,
            $request->hasFile('image_lower') ? 'new' : null,
        );

        foreach (self::IMAGE_FIELDS as $field) {
            $validated[$field] = $this->upload($request, $field);
        }
        unset($validated['remove_image'], $validated['remove_pieces']);

        $strap = Strap::create($validated);
        $this->activityLogger->record($request->user(), 'strap.created', 'strap', (int) $strap->id, $strap->name, "Added strap \"{$strap->name}\".");

        return response()->json($this->present($strap), 201);
    }

    public function update(Request $request, Strap $strap)
    {
        $validated = $request->validate($this->rules());

        // Work out the resulting photos before touching any file
        $final = [];
        foreach (self::IMAGE_FIELDS as $field) {
            $removing = ($field === 'image' && $request->boolean('remove_image'))
                || ($field !== 'image' && $request->boolean('remove_pieces'));
            $final[$field] = $request->hasFile($field) ? 'new' : ($removing ? null : $strap->{$field});
        }
        $this->ensureHasPhoto($final['image'], $final['image_upper'], $final['image_lower']);

        $oldFiles = [];
        foreach (self::IMAGE_FIELDS as $field) {
            if ($request->hasFile($field)) {
                $validated[$field] = $this->upload($request, $field);
                if ($strap->{$field}) $oldFiles[] = $strap->{$field};
            } elseif ($final[$field] === null && $strap->{$field}) {
                $validated[$field] = null;
                $oldFiles[] = $strap->{$field};
            } else {
                unset($validated[$field]);
            }
        }
        unset($validated['remove_image'], $validated['remove_pieces']);

        $strap->update($validated);
        foreach ($oldFiles as $path) {
            $this->imageService->deleteOldImage($path);
        }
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

        $files = array_filter([$strap->image, $strap->image_upper, $strap->image_lower]);
        $name = $strap->name;
        $id = (int) $strap->id;
        $strap->delete();
        foreach ($files as $path) {
            $this->imageService->deleteOldImage($path);
        }
        $this->activityLogger->record($request->user(), 'strap.deleted', 'strap', $id, $name, "Deleted strap \"{$name}\".");

        return response()->noContent();
    }
}
