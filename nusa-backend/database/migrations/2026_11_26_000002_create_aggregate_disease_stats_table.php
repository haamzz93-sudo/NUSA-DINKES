<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('aggregate_disease_stats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('village_id')->constrained('villages')->cascadeOnDelete();
            $table->integer('year')->default(2026);
            $table->string('period', 50)->default('Januari-November');
            $table->integer('dewasa_screened_dm')->default(0);
            $table->integer('dewasa_dm_cases')->default(0);
            $table->integer('dewasa_dm_history')->default(0);
            $table->integer('dewasa_screened_ht')->default(0);
            $table->integer('dewasa_ht_cases')->default(0);
            $table->integer('lansia_screened_dm')->default(0);
            $table->integer('lansia_dm_cases')->default(0);
            $table->integer('lansia_dm_history')->default(0);
            $table->integer('lansia_screened_ht')->default(0);
            $table->integer('lansia_ht_cases')->default(0);
            $table->integer('total_dm_cases')->default(0);
            $table->integer('total_ht_cases')->default(0);
            $table->integer('total_screened')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aggregate_disease_stats');
    }
};
