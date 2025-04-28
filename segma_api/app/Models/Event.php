<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    protected $guarded = ['id'];

    public function users () {
        return $this->belongsToMany(User::class,'event_registrations','event_id','user_id');
    }
}
