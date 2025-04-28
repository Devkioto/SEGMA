<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Technical_data extends Model
{
    protected $table = 'technical_data';

    protected $guarded = ['id'];

    public function watch () {
        return $this->hasOne(Watch::class,'watch_id'); //continue
    }
}
