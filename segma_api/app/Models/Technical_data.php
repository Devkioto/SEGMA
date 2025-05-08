<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Technical_data extends Model
{
    protected $table = 'technical_data';

    protected $guarded = ['id'];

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


