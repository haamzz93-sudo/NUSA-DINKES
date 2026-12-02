<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Patient extends Model
{
    protected $guarded = [];

    protected $casts = [
        'birth_date' => 'date',
        'is_verified_ktp' => 'boolean',
    ];

    public function village(): BelongsTo
    {
        return $this->belongsTo(Village::class);
    }

    public function screenings(): HasMany
    {
        return $this->hasMany(ScreeningRecord::class);
    }
}
