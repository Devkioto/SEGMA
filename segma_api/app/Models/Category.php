<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Testing\Fluent\Concerns\Has;

class Category extends Model
{
    use HasFactory;
    protected $fillable = ['name', 'description', 'slug'];

    public function watches()
    {
        return $this->belongsToMany(Watch::class, 'category_watch', 'category_id', 'watch_id');
    }

}
