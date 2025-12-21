<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;


class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'first_name',
        'last_name',
        'title',
        'birth_date',
        'country_region',
        'language',
        'email',
        'password',
        'profile_img',
        'google_id',
        'facebook_id',
        'email_verified_at',
        'is_pro'
    ];

    protected $appends = [
        'profile_img_url',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'profile_img'
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'birth_date' => 'date',
            'password' => 'hashed',
            'is_pro' => 'boolean',
        ];
    }


    /**
     * Get the profile image URL.
     *
     * @return string
     */
    public function getProfileImgUrlAttribute()
    {
        if ($this->google_id || $this->facebook_id) {
            return $this->profile_img;
        }
        return $this->profile_img
            ? asset('storage/' . $this->profile_img)
            : asset('storage/default-avatar.png');
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function posts()
    {
        return $this->hasMany(Post::class);
    }

    public function postcomments()
    {
        return $this->hasMany(PostComment::class);
    }

    public function events()
    {
        return $this->belongsToMany(Event::class, 'event_registrations', 'user_id', 'event_id');
    }

    public function auction()
    {
        return $this->hasMany(Auction::class);
    }

    public function messages()
    {
        return $this->hasMany(Message::class);
    }

    /**
     * Check if the user has pro membership.
     *
     * @return bool
     */
    public function isPro()
    {
        return $this->is_pro;
    }
}
