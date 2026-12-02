<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AggregateDiseaseStat extends Model
{
    protected $guarded = [];

    public function village(): BelongsTo
    {
        return $this->belongsTo(Village::class);
    }
}
