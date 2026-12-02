<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SatuSehatSyncLog extends Model
{
    protected $table = 'satusehat_sync_logs';

    protected $guarded = [];

    protected $casts = [
        'payload_summary' => 'array',
        'synced_at' => 'datetime',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }
}
