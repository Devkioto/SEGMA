<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    protected $table = 'categories';
    protected $guarded = ['id'];

    public function watches()
    {
        return $this->belongsToMany(Watch::class, 'category_watch', 'category_id', 'watch_id');
    }

}
