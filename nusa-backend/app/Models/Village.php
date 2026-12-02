<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Village extends Model
{
    protected $guarded = [];

    protected $casts = [
        'geojson_boundary' => 'array',
        'center_lat' => 'float',
        'center_lng' => 'float',
    ];

    public function stats(): HasMany
    {
        return $this->hasMany(AggregateDiseaseStat::class);
    }

    public function patients(): HasMany
    {
        return $this->hasMany(Patient::class);
    }
}
