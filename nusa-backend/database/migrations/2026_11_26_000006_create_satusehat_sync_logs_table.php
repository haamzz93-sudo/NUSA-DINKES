<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('satusehat_sync_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->nullable()->constrained('patients')->nullOnDelete();
            $table->string('patient_name', 200)->nullable();
            $table->string('resource_type', 50); // Patient, Observation, Condition
            $table->string('resource_id', 100)->nullable();
            $table->enum('sync_direction', ['PULL', 'PUSH'])->default('PUSH');
            $table->enum('status', ['SUCCESS', 'PENDING', 'FAILED'])->default('SUCCESS');
            $table->json('payload_summary')->nullable();
            $table->timestamp('synced_at')->useCurrent();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('satusehat_sync_logs');
    }
};
