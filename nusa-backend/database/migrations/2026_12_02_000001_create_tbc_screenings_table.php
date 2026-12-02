<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tbc_screenings', function (Blueprint $table) {
            $table->id();
            $table->string('nik', 20)->nullable();
            $table->string('patient_name', 200);
            $table->integer('age')->nullable();
            $table->string('kecamatan', 100)->default('Jiwan');
            $table->string('desa', 100)->nullable();
            $table->boolean('batuk_2_minggu')->default(false);
            $table->boolean('demam_keringat_malam')->default(false);
            $table->boolean('berat_badan_turun')->default(false);
            $table->string('toraks_result', 100); // Normal, Suspek TB Paru, Indikasi TB Aktif
            $table->integer('ai_confidence')->default(0);
            $table->json('findings_json')->nullable();
            $table->string('recommendation', 255)->nullable();
            $table->string('satusehat_status', 50)->default('SYNCED');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tbc_screenings');
    }
};
