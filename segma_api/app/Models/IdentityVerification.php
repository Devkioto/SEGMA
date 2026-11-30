<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

/**
 * A user's identity check (ID card / passport + selfie), reviewed by an admin.
 * Document images are stored encrypted on the private "identity" disk and are
 * only ever streamed to admins (IdentityVerificationController::document).
 */
class IdentityVerification extends Model
{
    public const STATUSES = ['pending', 'approved', 'rejected'];
    public const DOCUMENT_TYPES = ['id_card', 'passport', 'driver_license'];
    public const FILES = [
        'front' => 'document_front_path',
        'back' => 'document_back_path',
        'selfie' => 'selfie_path',
    ];

    protected $fillable = [
        'user_id', 'status',
        'legal_first_name', 'legal_last_name', 'date_of_birth', 'nationality', 'phone',
        'address_line', 'city', 'postal_code', 'country',
        'document_type', 'document_number', 'document_expiry',
        'document_front_path', 'document_back_path', 'selfie_path',
        'terms_accepted_at', 'submitted_ip', 'submitted_user_agent',
        'reviewed_by', 'reviewed_at', 'rejection_reason',
    ];

    protected $hidden = ['document_front_path', 'document_back_path', 'selfie_path', 'document_number'];

    protected $casts = [
        'date_of_birth' => 'date',
        'document_expiry' => 'date',
        'document_number' => 'encrypted',
        'terms_accepted_at' => 'datetime',
        'reviewed_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /** Remove the stored document images (used when a user is deleted). */
    public function deleteFiles(): void
    {
        foreach (self::FILES as $column) {
            if ($this->{$column}) {
                Storage::disk('identity')->delete($this->{$column});
            }
        }
    }
}
