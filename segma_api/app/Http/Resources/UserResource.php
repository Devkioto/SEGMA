<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id'=> $this->id,
            'full_name' => trim($this->first_name . ' ' . $this->last_name),
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'title' => $this->title,
            'birth_date' => $this->birth_date?->format('Y-m-d'),
            'country_region' => $this->country_region,
            'phone' => $this->phone,
            'language' => $this->language,
            'email' => $this->email,
            'email_verified' => $this->email_verified_at !== null,
            'has_password' => ! empty($this->resource->getAuthPassword()),
            'signed_in_with' => $this->google_id ? 'google' : ($this->facebook_id ? 'facebook' : 'email'),
            'member_since' => $this->created_at?->toDateString(),
            'avatar' => $this->profile_img_url,
            'is_pro' => $this->is_pro,
            'bidding_limit' => $this->bidding_limit !== null ? (float) $this->bidding_limit : null,
            'identity_status' => $this->resource->identityStatus(),
            'identity_verified' => $this->resource->isIdentityVerified(),
            'is_admin' => \App\Models\Admin::where('email', $this->email)->exists(),
            'posts' => $this->posts,
        ];
    }
}
