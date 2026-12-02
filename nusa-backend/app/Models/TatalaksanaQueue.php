<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TatalaksanaQueue extends Model
{
    protected $guarded = [];

    protected $casts = [
        'birth_date' => 'date',
        'last_service_date' => 'date',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }
}
