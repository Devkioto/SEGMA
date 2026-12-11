<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;


class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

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
        'phone',
        'language',
        'email',
        'password',
        'profile_img',
        'google_id',
        'facebook_id',
        'email_verified_at',
        'is_pro',
        'notification_preferences',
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
            'bidding_limit' => 'decimal:2',
            'notification_preferences' => 'array',
        ];
    }


    /**
     * Get the profile image URL (Gmail/Google or Facebook avatar for social login, or uploaded image).
     *
     * @return string|null
     */
    public function getProfileImgUrlAttribute()
    {
        // A full URL is the Google/Facebook photo; anything else is an upload
        // (social users can upload their own photo too)
        if (str_starts_with((string) $this->profile_img, 'http')) {
            $url = $this->profile_img;
            // Request larger Gmail/Google profile image (default is 96px; 400px looks better in UI)
            if ($url && $this->google_id && str_contains((string) $url, 'googleusercontent.com')) {
                $url = preg_replace('/=s\d+(-c)?/', '=s400$1', $url) ?: $url;
            }
            return $url;
        }
        return $this->profile_img
            ? asset('storage/' . $this->profile_img)
            : null;
    }

    /** All identity checks this user submitted (latest first). */
    public function identityVerifications()
    {
        return $this->hasMany(IdentityVerification::class)->latest('id');
    }

    /** The user's most recent identity check, if any. */
    public function latestIdentityVerification()
    {
        return $this->hasOne(IdentityVerification::class)->latestOfMany();
    }

    public function identityStatus(): string
    {
        return $this->latestIdentityVerification?->status ?? 'none';
    }

    public function isIdentityVerified(): bool
    {
        return $this->identityVerifications()->where('status', 'approved')->exists();
    }

    public function bids()
    {
        return $this->hasMany(Bid::class);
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
