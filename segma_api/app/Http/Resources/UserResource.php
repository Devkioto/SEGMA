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
            'full_name' => $this->first_name . ' ' . $this->last_name,
            'title' => $this->title,
            'birth_date' => $this->birth_date,
            'country_region' => $this->country_region,
            'language' => $this->language,
            'email' => $this->email,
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
