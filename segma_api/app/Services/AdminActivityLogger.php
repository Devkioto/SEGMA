<?php

namespace App\Services;

use App\Models\AdminActivity;
use App\Models\User;

class AdminActivityLogger
{
    public function record(
        User $actor,
        string $action,
        string $subjectType,
        int $subjectId,
        ?string $subjectLabel,
        string $description,
        array $properties = []
    ): void {
        AdminActivity::create([
            'actor_id' => $actor->getKey(),
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'subject_label' => $subjectLabel,
            'description' => $description,
            'properties' => $properties,
        ]);
    }
}
