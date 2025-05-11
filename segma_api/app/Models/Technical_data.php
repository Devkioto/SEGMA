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
        'dial_color',
        'features',
    ];

    public function watch()
    {
        return $this->belongsTo(Watch::class);
    }
}


