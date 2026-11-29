<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * A watch brand (Omega, Rolex, ...). Its collections are Category rows.
 */
class Brand extends Model
{
    protected $fillable = ['name'];

    public function collections()
    {
        return $this->hasMany(Category::class)->orderBy('name');
    }
}
