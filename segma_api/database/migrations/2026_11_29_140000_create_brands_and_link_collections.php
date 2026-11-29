<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Brands (Omega, Rolex, ...) own collections (De Ville, Seamaster, ...).
 * Collections are the existing `categories` rows.
 *
 * Additive only: creates `brands`, adds nullable `categories.brand_id`, and
 * fills empty values. Nothing is deleted or overwritten.
 */
return new class extends Migration
{
    /** Well-known collections and the brand they belong to (matched case-insensitively). */
    private const KNOWN_COLLECTIONS = [
        'de ville' => 'Omega',
        'seamaster' => 'Omega',
        'speedmaster' => 'Omega',
        'constellation' => 'Omega',
    ];

    /** Category names that are really brand names. */
    private const KNOWN_BRANDS = [
        'Omega', 'Rolex', 'Patek Philippe', 'Audemars Piguet', 'Richard Mille',
        'IWC', 'Hublot', 'Cartier', 'Jaeger-LeCoultre', 'Breitling', 'Tudor',
        'Tag Heuer', 'TAG Heuer', 'Vacheron Constantin', 'Blancpain', 'Panerai',
    ];

    public function up(): void
    {
        Schema::create('brands', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->timestamps();
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->foreignId('brand_id')->nullable()->after('name')
                ->constrained('brands')->nullOnDelete();
        });

        $brandId = function (string $name): int {
            $existing = DB::table('brands')->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->value('id');
            return $existing ?? DB::table('brands')->insertGetId([
                'name' => $name, 'created_at' => now(), 'updated_at' => now(),
            ]);
        };

        $knownBrands = collect(self::KNOWN_BRANDS)->keyBy(fn ($b) => mb_strtolower($b));

        // 1. Link collections to brands (only categories without a brand yet)
        foreach (DB::table('categories')->whereNull('brand_id')->get(['id', 'name']) as $category) {
            $key = mb_strtolower(trim($category->name));
            $brand = self::KNOWN_COLLECTIONS[$key] ?? $knownBrands->get($key);
            if ($brand) {
                DB::table('categories')->where('id', $category->id)->update(['brand_id' => $brandId($brand)]);
            }
        }

        // 2. Brands already typed on watches become brand records too
        DB::table('watches')->whereNotNull('brand')->where('brand', '!=', '')
            ->distinct()->pluck('brand')
            ->each(fn ($name) => $brandId(trim($name)));

        // 3. Fill each watch's empty brand from its collection's brand
        $collectionBrands = DB::table('categories')
            ->join('brands', 'brands.id', '=', 'categories.brand_id')
            ->get(['categories.id as collection_id', 'brands.name as brand_name'])
            ->pluck('brand_name', 'collection_id');

        foreach (DB::table('category_watch')->get(['watch_id', 'category_id']) as $link) {
            $brand = $collectionBrands[$link->category_id] ?? null;
            if (!$brand) {
                continue;
            }
            DB::table('watches')
                ->where('id', $link->watch_id)
                ->where(fn ($q) => $q->whereNull('brand')->orWhere('brand', ''))
                ->update(['brand' => $brand]);
        }

        // 4. Watches still without a brand (e.g. filed under "Exclusive"): use the
        //    title, when it starts with a known collection ("De Ville Tourbillon" → Omega)
        $collectionNames = DB::table('categories')
            ->join('brands', 'brands.id', '=', 'categories.brand_id')
            ->get(['categories.name as collection_name', 'brands.name as brand_name'])
            ->mapWithKeys(fn ($row) => [mb_strtolower(trim($row->collection_name)) => $row->brand_name]);

        $unbranded = DB::table('watches')
            ->where(fn ($q) => $q->whereNull('brand')->orWhere('brand', ''))
            ->get(['id', 'title']);

        foreach ($unbranded as $watch) {
            $title = mb_strtolower(trim($watch->title ?? ''));
            foreach ($collectionNames as $collection => $brand) {
                if ($title === $collection || str_starts_with($title, $collection . ' ')) {
                    DB::table('watches')->where('id', $watch->id)->update(['brand' => $brand]);
                    break;
                }
            }
        }
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropConstrainedForeignId('brand_id');
        });
        Schema::dropIfExists('brands');
        // watches.brand values filled in by up() are left as they are.
    }
};
