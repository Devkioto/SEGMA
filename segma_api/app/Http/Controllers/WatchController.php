<?php

namespace App\Http\Controllers;

use App\Http\Resources\WatchResource;
use App\Models\Admin;
use App\Models\CaseMaterial;
use App\Models\Category;
use App\Models\Technical_data;
use App\Models\Watch;
use App\Services\ImageService;
use App\Services\AdminActivityLogger;
use ArrayObject;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class WatchController extends Controller
{
    public function __construct(
        private ImageService $imageService,
        private AdminActivityLogger $activityLogger
    )
    {
        //
    }
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => 'sometimes|nullable|string|max:200',
            'category_id' => 'sometimes|nullable|integer|exists:categories,id',
            'stock_status' => 'sometimes|nullable|in:available,low,out',
            // segma = SEGMA's own watches, members = watches members sell
            'seller' => 'sometimes|nullable|in:segma,members',
        ]);
        // Drafts are hidden from the public; admins can ask for them (?include_drafts=1)
        $filters['published_only'] = !($request->boolean('include_drafts') && $this->canSeeDrafts($request));

        // Pagination limit
        $limit = min((int)$request->input('limit', 12), 100); // Max 100 per page
        $page = max(1, (int)$request->input('page', 1));
        $technicalDataFields = [
            'id',
            'watch_id',
            'reference',
            'case_diameter',
            'case_thickness',
            'water_resistance',
            'movement',
            'battery_life',
            'crystal',
            'weight',
            'features',
            'dial_color',
        ];

        if ($request->has('type')) {
            $number = $request->input('number');

            $baseWith = [
                'categories' => fn($q) => $q->select('categories.id', 'categories.name'),
                'case_materials' => fn($q) => $q->select('case_materials.id', 'case_materials.material'),
                'watch_images' => fn($q) => $q->select('id', 'watch_id', 'image_path')->limit(3),
                'technical_data' => fn($q) => $q->select($technicalDataFields)
            ];

            $query = match ($request->input('type')) {
                // Homepage showcases are chosen by admins (WatchController::updateShowcase)
                'exclusive' => Watch::with($baseWith)->where('is_exclusive', true)->latest('updated_at'),
                'new' => Watch::with($baseWith)->where('is_new_arrival', true)->latest('updated_at'),
                'all' => Watch::with($baseWith),
                default => null,
            };

            if ($query === null) {
                return response()->json(['message' => 'Invalid type provided'], 400);
            }

            $this->applyListFilters($query, $filters);

            // Homepage showcases never show more than Watch::SHOWCASE_LIMIT
            $isShowcase = in_array($request->input('type'), ['exclusive', 'new'], true);
            if ($isShowcase && ($number === null || strtolower($number) === 'all' || (int) $number > Watch::SHOWCASE_LIMIT)) {
                $number = Watch::SHOWCASE_LIMIT;
            }

            if ($number !== null && strtolower((string) $number) !== 'all') {
                $query->limit((int)$number);
                return WatchResource::collection($query->get());
            }

            return WatchResource::collection($query->paginate($limit));
        }

        // Default: paginated list
        $query = Watch::with([
            'categories' => fn($q) => $q->select('categories.id', 'categories.name'),
            'case_materials' => fn($q) => $q->select('case_materials.id', 'case_materials.material'),
            'watch_images' => fn($q) => $q->select('id', 'watch_id', 'image_path')->limit(3),
            'technical_data' => fn($q) => $q->select($technicalDataFields)
        ]);
        $this->applyListFilters($query, $filters);

        return WatchResource::collection($query->paginate($limit));
    }

    /** Validation for the luxury-listing details (shared by store and update). */
    private function listingRules(): array
    {
        return [
            'condition' => 'nullable|in:new,unworn,pre_owned,vintage',
            'box_papers' => 'nullable|in:full_set,watch_only,box_only,papers_only',
            'production_year' => 'nullable|integer|min:1800|max:' . ((int) date('Y') + 1),
            'movement_type' => 'nullable|in:automatic,manual,quartz,spring_drive',
            'calibre' => 'nullable|string|max:100',
            'limited_edition' => 'nullable|string|max:50',
            'retail_price' => 'nullable|numeric|min:0|max:9999999999',
            'status' => 'nullable|in:published,draft',
        ];
    }

    /** Validation for the strap links and the "watch without strap" image. */
    private function strapRules(): array
    {
        return [
            'straps' => 'nullable|array',
            'straps.*.id' => 'required|integer|distinct|exists:straps,id',
            'straps.*.is_default' => 'nullable|boolean',
            'straps.*.remove_worn' => 'nullable|boolean',
            'strap_worn_images' => 'nullable|array',
            'strap_worn_images.*' => 'file|image|max:8192',
            'head_img' => 'nullable|file|image|max:8192',
            'remove_head_img' => 'nullable|boolean',
        ];
    }

    /** Keys handled by syncWatchStraps(), never mass-assigned onto the watch. */
    private const STRAP_INPUT_KEYS = ['straps', 'strap_worn_images', 'head_img', 'remove_head_img'];

    /**
     * Save the "watch without strap" image and the compatible straps (with
     * an optional photo of the watch on each strap). Only runs when the form
     * says it sent the straps section (straps_present=1).
     */
    private function syncWatchStraps(Request $request, Watch $watch): void
    {
        // Watch without strap
        if ($request->hasFile('head_img')) {
            $old = $watch->head_img;
            $watch->update(['head_img' => $this->imageService->uploadAndFitWebp($request->file('head_img'), 'watch/heads', 1400, 1400)]);
            if ($old) $this->imageService->deleteOldImage($old);
        } elseif ($request->boolean('remove_head_img') && $watch->head_img) {
            $this->imageService->deleteOldImage($watch->head_img);
            $watch->update(['head_img' => null]);
        }

        if (!$request->boolean('straps_present')) {
            return;
        }

        $incoming = array_values($request->input('straps', []));
        $existing = $watch->straps()->get()->keyBy('id');
        $files = $request->file('strap_worn_images', []);

        // Linked straps are optional extras: the watch comes on the strap shown in
        // its photos, so no library strap is marked as the default/original.
        $sync = [];
        foreach ($incoming as $index => $item) {
            $strapId = (int) $item['id'];
            $worn = $existing->get($strapId)?->pivot?->worn_image;

            if (isset($files[$strapId])) {
                $newWorn = $this->imageService->uploadAndFitWebp($files[$strapId], 'watch/straps', 1400, 1400);
                if ($worn) $this->imageService->deleteOldImage($worn);
                $worn = $newWorn;
            } elseif (filter_var($item['remove_worn'] ?? false, FILTER_VALIDATE_BOOLEAN) && $worn) {
                $this->imageService->deleteOldImage($worn);
                $worn = null;
            }

            $sync[$strapId] = [
                'is_default' => false,
                'worn_image' => $worn,
                'sort_order' => $index,
            ];
        }

        // Straps no longer linked: remove their "on this strap" photos
        foreach ($existing as $strapId => $strap) {
            if (!isset($sync[$strapId]) && $strap->pivot->worn_image) {
                $this->imageService->deleteOldImage($strap->pivot->worn_image);
            }
        }

        $watch->straps()->sync($sync);
    }

    /** Admins may see draft watches (?include_drafts=1); everyone else only published ones. */
    private function canSeeDrafts(Request $request): bool
    {
        $user = $request->user('sanctum');
        return $user !== null && Admin::where('email', $user->email)->exists();
    }

    /** Brand name of a collection (category), or null if it has none. */
    private function brandOfCollection($categoryId): ?string
    {
        return Category::with('brand:id,name')->find($categoryId)?->brand?->name;
    }

    private function applyListFilters(Builder $query, array $filters): void
    {
        $query->with('seller:id,first_name,last_name');

        if (($filters['seller'] ?? null) === 'members') {
            $query->whereNotNull('listing_status');
        } elseif (($filters['seller'] ?? null) === 'segma') {
            $query->whereNull('listing_status');
        }

        if ($filters['published_only'] ?? true) {
            $query->where('status', 'published');
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function (Builder $searchQuery) use ($search) {
                $searchQuery
                    ->where('title', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['category_id'])) {
            $query->whereHas('categories', fn(Builder $categoryQuery) =>
                $categoryQuery->whereKey($filters['category_id'])
            );
        }

        if (($filters['stock_status'] ?? null) === 'available') {
            $query->where('stock', '>', 0);
        } elseif (($filters['stock_status'] ?? null) === 'low') {
            $query->whereBetween('stock', [1, 3]);
        } elseif (($filters['stock_status'] ?? null) === 'out') {
            $query->where('stock', '<=', 0);
        }
    }



    /**
     * Admin: choose whether a watch appears in the homepage
     * "Exclusive" and/or "New Arrivals" sections.
     */
    public function updateShowcase(Request $request, $id)
    {
        $validated = $request->validate([
            'is_exclusive' => 'sometimes|boolean',
            'is_new_arrival' => 'sometimes|boolean',
        ]);

        if (empty($validated)) {
            throw ValidationException::withMessages([
                'is_exclusive' => 'Provide is_exclusive and/or is_new_arrival.',
            ]);
        }

        $labels = ['is_exclusive' => 'Exclusive', 'is_new_arrival' => 'New Arrivals'];

        $watch = DB::transaction(function () use ($id, $validated, $labels) {
            $watch = Watch::lockForUpdate()->findOrFail($id);

            // Each homepage section holds at most Watch::SHOWCASE_LIMIT watches.
            foreach ($validated as $flag => $on) {
                if (!$on || $watch->{$flag}) {
                    continue; // deselecting, or already selected
                }
                $count = Watch::where($flag, true)->lockForUpdate()->count();
                if ($count >= Watch::SHOWCASE_LIMIT) {
                    throw ValidationException::withMessages([
                        $flag => "{$labels[$flag]} already has " . Watch::SHOWCASE_LIMIT
                            . " watches. Remove one before adding another.",
                    ]);
                }
            }

            $watch->update($validated);
            return $watch;
        });

        $changes = collect($validated)
            ->map(fn($on, $key) => ($on ? 'added to ' : 'removed from ') . $labels[$key])
            ->implode(', ');

        $this->activityLogger->record(
            $request->user(),
            'watch.showcase_updated',
            'watch',
            (int) $watch->id,
            $watch->title,
            "Homepage showcase for \"{$watch->title}\": {$changes}.",
            $validated
        );

        return response()->json([
            'id' => $watch->id,
            'is_exclusive' => $watch->is_exclusive,
            'is_new_arrival' => $watch->is_new_arrival,
            'counts' => $this->showcaseCounts(),
        ]);
    }

    /** Admin: how many watches each homepage section currently holds. */
    public function showcaseSummary()
    {
        return response()->json(['counts' => $this->showcaseCounts()]);
    }

    private function showcaseCounts(): array
    {
        return [
            'limit' => Watch::SHOWCASE_LIMIT,
            'is_exclusive' => Watch::where('is_exclusive', true)->count(),
            'is_new_arrival' => Watch::where('is_new_arrival', true)->count(),
        ];
    }

    public function show($id)
    {
        $watch = Watch::with(['categories', 'case_materials', 'watch_images', 'watch_videos', 'auctions', 'technical_data', 'straps', 'seller:id,first_name,last_name'])->findOrFail($id);
        // Draft watches are only visible to admins, and to the member selling it
        $isSeller = $watch->seller_id && (int) auth('sanctum')->id() === (int) $watch->seller_id;
        if ($watch->status === 'draft' && !$isSeller && !$this->canSeeDrafts(request())) {
            abort(404);
        }
        return response()->json(new WatchResource($watch));
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'title' => 'sometimes|string|max:200',
            'subTitle' => 'sometimes|string|max:200',
            'price' => 'sometimes|numeric',
            'review' => 'sometimes|nullable|numeric|min:0|max:5',
            'color' => 'sometimes|string',
            'made_in' => 'sometimes|string|max:100',
            'warranty' => 'sometimes|string|max:100',
            'stock' => 'sometimes|integer',
            'size' => 'sometimes|string|max:45',
            'release_date' => 'sometimes|date',
            'description' => 'sometimes|string',
            'serial_number' => 'sometimes|string|max:255',
            'gender' => 'sometimes|string',
            'main_img' => 'sometimes|file|image',
            'dial_color' => 'sometimes|string',
            'catalogue' => 'sometimes|string',
            'moreImgs.*' => 'nullable|file|image',
            'video' => 'nullable|file|mimetypes:video/mp4,video/avi,video/mpeg',
            'technicalData' => 'sometimes|array',
            'technicalData.*' => 'nullable|string|max:255',
            'case_materials' => 'sometimes|array',
            'features' => 'sometimes|array',
            ...$this->listingRules(),
            ...$this->strapRules(),
        ]);

        $watch = Watch::with(['technical_data', 'categories', 'case_materials', 'watch_images', 'watch_videos'])
            ->find($id);
        $previousTitle = $watch->title;

        // Handle main image update
        if ($request->hasFile('main_img')) {
            $file = $request->file('main_img');
            $validated['main_img'] = $this->imageService->uploadAndConvertToWebp($file, 'watch/images', 700, 700, 100);

            // Delete old image if exists
            if ($watch->main_img) {
                $this->imageService->deleteOldImage($watch->main_img);
            }
        }

        // Update watch attributes (strap inputs and uploaded files are handled separately)
        $watch->update(collect($validated)->except(self::STRAP_INPUT_KEYS)->all());
        $this->syncWatchStraps($request, $watch);

        // Handle technical data update
        if ($request->has('technicalData')) {
            $technicalData = $request->input('technicalData');
            $features = $request->boolean('features_present')
                ? implode(',', $request->input('features', []))
                : ($request->has('features') ? implode(',', $request->input('features')) : $watch->technical_data->features);

            $watch->technical_data()->updateOrCreate(
                ['watch_id' => $watch->id],
                [
                    'reference' => $technicalData['reference'] ?? $watch->technical_data->reference,
                    'case_diameter' => $technicalData['case_diameter'] ?? $watch->technical_data->case_diameter,
                    'case_thickness' => $technicalData['case_thickness'] ?? $watch->technical_data->case_thickness,
                    'water_resistance' => $technicalData['water_resistance'] ?? $watch->technical_data->water_resistance,
                    'movement' => $technicalData['movement'] ?? $watch->technical_data->movement,
                    'battery_life' => $technicalData['battery_life'] ?? $watch->technical_data->battery_life,
                    'crystal' => $technicalData['crystal'] ?? $watch->technical_data->crystal,
                    'weight' => $technicalData['weight'] ?? $watch->technical_data->weight,
                    'dial_color' => $validated['dial_color'] ?? $watch->technical_data->dial_color,
                    'features' => $features
                ]
            );
        }

        // Handle category (collection) update; the watch takes the collection's brand
        if ($request->has('catalogue')) {
            $watch->categories()->sync([$request->input('catalogue')]);
            if ($brand = $this->brandOfCollection($request->input('catalogue'))) {
                $watch->update(['brand' => $brand]);
            }
        }

        // Handle additional images
        if ($request->hasFile('moreImgs')) {
            // Delete existing images if needed
            $watch->watch_images()->delete();

            foreach ($request->file('moreImgs') as $image) {
                $path = $this->imageService->uploadAndConvertToWebp($image, 'watch/images', 700, 1000, 100);
                $watch->watch_images()->create(['image_path' => $path]);
            }
        }

        // Handle case materials update
        if ($request->has('case_materials') || $request->boolean('case_materials_present')) {
            $watch->case_materials()->sync($request->input('case_materials', []));
        }

        // Handle video update
        if ($request->hasFile('video')) {
            // Delete old video if exists
            if ($watch->watch_videos()->exists()) {
                Storage::delete($watch->watch_videos->first()->video_path);
                $watch->watch_videos()->delete();
            }

            $path = $request->file('video')->store('watch/videos', 'public');
            $watch->watch_videos()->create(['video_path' => $path]);
        }

        $this->activityLogger->record(
            $request->user(),
            'watch.updated',
            'watch',
            (int) $watch->id,
            $watch->title,
            "Updated watch \"{$watch->title}\".",
            ['changed_fields' => array_keys($validated), 'previous_title' => $previousTitle]
        );

        return response()->json(new WatchResource($watch->load([
            'categories',
            'case_materials',
            'watch_images',
            'watch_videos',
            'technical_data',
            'straps'
        ])));
    }
    //! delete
    public function destroy(Request $request, $id)
    {
        $watch = Watch::with(['watch_images', 'watch_videos', 'straps'])->findOrFail($id);

        try {
            // Delete main image
            if ($watch->main_img) {
                $this->imageService->deleteOldImage($watch->main_img); // ✅ Use ImageService
            }

            // Delete additional images
            foreach ($watch->watch_images as $image) {
                $this->imageService->deleteOldImage($image->image_path);
            }

            // Delete videos (stored on the public disk)
            foreach ($watch->watch_videos as $video) {
                Storage::disk('public')->delete($video->video_path);
            }

            // Delete the "without strap" image and the "on this strap" photos
            // (the strap links themselves are removed by the foreign key)
            if ($watch->head_img) {
                $this->imageService->deleteOldImage($watch->head_img);
            }
            foreach ($watch->straps as $strap) {
                if ($strap->pivot->worn_image) {
                    $this->imageService->deleteOldImage($strap->pivot->worn_image);
                }
            }

            // Delete the watch record
            $watch->delete();

            $this->activityLogger->record(
                $request->user(),
                'watch.deleted',
                'watch',
                (int) $watch->id,
                $watch->title,
                "Deleted watch \"{$watch->title}\"."
            );

            return response()->json([
                'message' => 'Watch and all associated files deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to delete watch',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    //! store


    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:200',
            'subTitle' => 'required|string|max:200',
            'price' => 'required|numeric',
            'review' => 'nullable|numeric|min:0|max:5',
            'color' => 'required|string',
            'made_in' => 'required|string|max:100',
            'warranty' => 'required|string|max:100',
            'stock' => 'required|integer',
            'size' => 'required|string|max:45', // fixed capitalization
            'release_date' => 'required|date',
            'description' => 'required|string',
            'serial_number' => 'required|string|max:255',
            'gender' => 'required|string',
            'main_img' => 'required|file|image',
            'dial_color' => 'required|string',
            'catalogue' => 'required|exists:categories,id', // fixed validation
            'moreImgs.*' => 'nullable|file|image',
            'video' => 'nullable|file|mimetypes:video/mp4,video/avi,video/mpeg', // updated rule
            'technicalData' => 'required|array',
            'technicalData.*' => 'nullable|string|max:255',
            'case_materials' => 'required|array',
            // Optional: a watch may have no listed features (the form sends nothing then)
            'features' => 'nullable|array',
            ...$this->listingRules(),
            ...$this->strapRules(),
        ]);

        DB::beginTransaction();

        try {
            // Upload main image
            $attributes = [];
            $file = $request->file('main_img');
            $attributes['main_img'] = $this->imageService->uploadAndConvertToWebp($file, 'watch/images', 700, 700, 100);

            // Create Watch
            $watch = Watch::create([
                'title' => $request->input('title'),
                'subTitle' => $request->input('subTitle'),
                'price' => $request->input('price'),
                'review' => $request->input('review') ?: null,
                'color' => $request->input('color'),
                'made_in' => $request->input('made_in'),
                'warranty' => $request->input('warranty'),
                'stock' => $request->input('stock'),
                'size' => $request->input('size'), // fixed key
                'release_date' => $request->input('release_date'),
                'description' => $request->input('description'),
                'serial_number' => $request->input('serial_number'),
                'dial_color' => $request->input('dial_color'),
                'gender' => $request->input('gender'),
                'main_img' => $attributes['main_img'],
                // Brand comes from the chosen collection (e.g. Seamaster → Omega)
                'brand' => $this->brandOfCollection($request->input('catalogue')),
                // Listing details (all optional)
                'condition' => $validated['condition'] ?? null,
                'box_papers' => $validated['box_papers'] ?? null,
                'production_year' => $validated['production_year'] ?? null,
                'movement_type' => $validated['movement_type'] ?? null,
                'calibre' => $validated['calibre'] ?? null,
                'limited_edition' => $validated['limited_edition'] ?? null,
                'retail_price' => $validated['retail_price'] ?? null,
                'status' => $validated['status'] ?? 'published',
            ]);

            // Handle technical data
            $technicalData = $request->input('technicalData');
            $features = implode(',', (array) $request->input('features'));
            Technical_data::create([
                'watch_id' => $watch->id,
                'reference' => $technicalData['reference'] ?? null,
                'case_diameter' => $technicalData['case_diameter'] ?? null,
                'case_thickness' => $technicalData['case_thickness'] ?? null,
                'water_resistance' => $technicalData['water_resistance'] ?? null,
                'movement' => $technicalData['movement'] ?? null,
                'battery_life' => $technicalData['battery_life'] ?? null, // shown as "Power reserve"
                'crystal' => $technicalData['crystal'] ?? null,
                'weight' => $technicalData['weight'] ?? null,
                'dial_color' => $request->input('dial_color'),
                'features' => $features,
            ]);

            // Attach category
            $watch->categories()->attach($request->input('catalogue'));

            // Handle additional images
            if ($request->hasFile('moreImgs')) {
                foreach ($request->file('moreImgs') as $image) {
                    $path = $this->imageService->uploadAndConvertToWebp($image, 'watch/images', 700, 1000, 100);
                    $watch->watch_images()->create(['image_path' => $path]);
                }
            }

            // Attach case materials
            foreach ($request->input('case_materials') as $material) {
                $watch->case_materials()->attach($material);
            }

            // Handle video
            if ($request->hasFile('video')) {
                $path = $request->file('video')->store('watch/videos', 'public');
                $watch->watch_videos()->create(['video_path' => $path]);
            }

            // Watch without strap + compatible straps
            $this->syncWatchStraps($request, $watch);

            $this->activityLogger->record(
                $request->user(),
                'watch.created',
                'watch',
                (int) $watch->id,
                $watch->title,
                "Created watch \"{$watch->title}\".",
                ['price' => $watch->price, 'stock' => $watch->stock]
            );

            DB::commit();

            return response()->json(new WatchResource($watch->load([
                'categories',
                'case_materials',
                'watch_images',
                'watch_videos',
                'technical_data',
                'straps'
            ])), 201);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Watch creation failed: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'error' => 'Failed to create watch',
                'message' => $e->getMessage(),
                'debug' => config('app.debug') ? $e->getTraceAsString() : null
            ], 500);
        }
    }
}
