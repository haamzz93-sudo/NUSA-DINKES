<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('screening_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('patients')->cascadeOnDelete();
            $table->integer('systolic')->nullable();
            $table->integer('diastolic')->nullable();
            $table->integer('blood_glucose_random')->nullable();
            $table->string('diagnosis_icd10', 255)->nullable();
            $table->text('medical_action')->nullable();
            $table->string('satusehat_observation_id', 100)->nullable();
            $table->string('satusehat_condition_id', 100)->nullable();
            $table->timestamp('checked_at')->useCurrent();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('screening_records');
    }
};
