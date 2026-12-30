<?php

use App\Http\Controllers\Api\V1\AdminController;
use App\Http\Controllers\Api\V1\AiPromptSettingController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\GisController;
use App\Http\Controllers\Api\V1\ImportAsikController;
use App\Http\Controllers\Api\V1\LandingCmsController;
use App\Http\Controllers\Api\V1\MedGemmaController;
use App\Http\Controllers\Api\V1\PatientController;
use App\Http\Controllers\Api\V1\SatuSehatController;
use App\Http\Controllers\Api\V1\TatalaksanaController;
use App\Http\Controllers\Api\V1\TbcController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/change-password', [AuthController::class, 'changePassword']);
    Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
    Route::post('/auth/request-password-reset', [AuthController::class, 'requestPasswordReset'])->middleware('throttle:5,1');
    Route::post('/auth/forgot-password-request', [AuthController::class, 'forgotPasswordRequest'])->middleware('throttle:5,1');
    Route::get('/auth/password-requests', [AuthController::class, 'myPasswordRequests']);

    Route::get('/gis/jiwan-choropleth', [GisController::class, 'jiwanChoropleth']);
    Route::get('/tbc', [TbcController::class, 'index']);
    Route::post('/tbc/scan-toraks', [TbcController::class, 'scanToraks'])->middleware('throttle:15,1');
    Route::post('/tbc/analyze-cluster', [TbcController::class, 'analyzeCluster'])->middleware('throttle:15,1');
    Route::post('/tbc/medgemma-opinion', [TbcController::class, 'medgemmaOpinion'])->middleware('throttle:15,1');
    Route::get('/tbc/xray-image/{filename}', [TbcController::class, 'serveXrayImage']);
    Route::get('/landing/settings', [LandingCmsController::class, 'show']);
    Route::get('/landing/media/{filename}', [LandingCmsController::class, 'media']);

    Route::middleware('nusa.auth')->group(function () {
        Route::get('/admin/settings', [AdminController::class, 'getSettings']);
        Route::post('/admin/settings', [AdminController::class, 'updateSettings']);
        Route::post('/admin/users', [AdminController::class, 'createUser']);
        Route::put('/admin/users/{id}', [AdminController::class, 'updateUser']);
        Route::delete('/admin/users/{id}', [AdminController::class, 'deleteUser']);
        Route::get('/admin/password-requests', [AdminController::class, 'getPasswordRequests']);
        Route::post('/admin/password-requests/{id}/resolve', [AdminController::class, 'resolvePasswordRequest']);
        Route::post('/admin/landing-settings', [LandingCmsController::class, 'update']);
        Route::post('/admin/landing-upload', [LandingCmsController::class, 'uploadMedia']);
        Route::post('/admin/landing-reset-media', [LandingCmsController::class, 'resetMedia']);

        Route::get('/ai-prompts', [AiPromptSettingController::class, 'index']);
        Route::post('/ai-prompts', [AiPromptSettingController::class, 'store']);
        Route::put('/ai-prompts/{id}', [AiPromptSettingController::class, 'update']);
        Route::post('/ai-prompts/{id}/activate', [AiPromptSettingController::class, 'activate']);
        Route::delete('/ai-prompts/{id}', [AiPromptSettingController::class, 'destroy']);

        Route::post('/patients/scan-match', [PatientController::class, 'scanMatch']);
        Route::post('/patients/save-screening', [PatientController::class, 'saveScreening']);
        Route::delete('/patients/screenings/{id}', [PatientController::class, 'deleteScreening']);

        Route::get('/tatalaksana', [TatalaksanaController::class, 'index']);
        Route::get('/tatalaksana/agregat', [TatalaksanaController::class, 'agregat']);
        Route::post('/tbc/{id}/feedback', [TbcController::class, 'submitFeedback']);
        Route::delete('/tbc/{id}', [TbcController::class, 'destroy']);

        Route::get('/satusehat/status', [SatuSehatController::class, 'status']);
        Route::post('/satusehat/sync-now', [SatuSehatController::class, 'syncNow']);

        Route::get('/import/asik-status', [ImportAsikController::class, 'status']);
        Route::post('/import/asik-excel', [ImportAsikController::class, 'import']);
        Route::post('/import/tatalaksana-json', [ImportAsikController::class, 'importTatalaksanaJson']);
        Route::post('/import/launch-asik-helper', [ImportAsikController::class, 'launchHelper']);
        Route::get('/import/asik-helper-status', [ImportAsikController::class, 'helperStatus']);
        Route::post('/import/asik-helper-status', [ImportAsikController::class, 'updateHelperStatus']);

        Route::get('/medgemma/status', [MedGemmaController::class, 'status']);
        Route::get('/medgemma/logs', [MedGemmaController::class, 'logs']);
        Route::post('/medgemma/analyze', [MedGemmaController::class, 'analyze']);
        Route::post('/medgemma/triage-questions', [MedGemmaController::class, 'triageQuestions']);
    });
});
