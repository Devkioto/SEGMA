<?php

namespace App\Models;

use App\Services\ImageService;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CaseMaterial extends Model
{
    use HasFactory;
    protected $fillable = ['material', 'description', 'path'];

    protected $hidden = ['path'];
    
    protected $appends = [
        'image_path'
    ];

    public function getImagePathAttribute()
    {
        return app(ImageService::class)->getImagePath($this->path);
    }

    public function watches()
    {
        return $this->belongsToMany(Watch::class, 'case_material_watch', 'case_material_id', 'watch_id');
    }
}
