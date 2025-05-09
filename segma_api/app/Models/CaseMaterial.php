<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CaseMaterial extends Model
{
    use HasFactory;
    protected $fillable = ['material'];

    public function watches()
    {
        return $this->belongsToMany(Watch::class,'case_material_watch', 'case_material_id', 'watch_id');
    }
}
