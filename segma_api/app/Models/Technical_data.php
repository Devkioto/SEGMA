<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Technical_data extends Model
{
    use HasFactory;
    protected $table = 'technical_data';

    protected $fillable = [
        'watch_id',
        'reference',
        'case_diameter',
        'case_thickness',
        'water_resistance',
        'movement',
        'battery_life',
        'crystal',
        'weight',
        'between_lugs',
        'lug_to_lug',
        'dial_color',
        'features',
    ];

    protected $fillable = [
        'description',
        'case_material',
        'technical_data',
        'feature',
    ];

    public function watch()
    {
        return $this->belongsTo(Watch::class);
    }
}


