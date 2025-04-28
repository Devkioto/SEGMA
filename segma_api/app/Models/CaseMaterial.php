<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CaseMaterial extends Model
{
    protected $guarded = ['id'];

    public function watches()
    {
        return $this->belongsToMany(Watch::class,'case_material_watch', 'case_material_id', 'watch_id');
    }
}
