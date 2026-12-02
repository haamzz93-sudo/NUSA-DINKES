<?php

use App\Http\Controllers\Api\V1\GisController;
use App\Http\Controllers\Api\V1\PatientController;
use App\Http\Controllers\Api\V1\SatuSehatController;
use App\Http\Controllers\Api\V1\TatalaksanaController;
use App\Http\Controllers\Api\V1\TbcController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/gis/jiwan-choropleth', [GisController::class, 'jiwanChoropleth']);

    Route::post('/patients/scan-match', [PatientController::class, 'scanMatch']);
    Route::post('/patients/save-screening', [PatientController::class, 'saveScreening']);

    Route::get('/tatalaksana', [TatalaksanaController::class, 'index']);

    Route::get('/tbc', [TbcController::class, 'index']);
    Route::post('/tbc/scan-toraks', [TbcController::class, 'scanToraks']);

    Route::get('/satusehat/status', [SatuSehatController::class, 'status']);
    Route::post('/satusehat/sync-now', [SatuSehatController::class, 'syncNow']);
});
