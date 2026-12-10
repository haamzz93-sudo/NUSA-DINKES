<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TbcScreening extends Model
{
    protected $guarded = [];

    protected $casts = [
        'batuk_2_minggu' => 'boolean',
        'demam_keringat_malam' => 'boolean',
        'berat_badan_turun' => 'boolean',
        'findings_json' => 'array',
        'xray_detail_json' => 'array',
    ];
}
