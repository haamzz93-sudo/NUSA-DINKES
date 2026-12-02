<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tatalaksana_queues', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->nullable()->constrained('patients')->nullOnDelete();
            $table->string('nik', 30)->default('Belum diketahui');
            $table->string('name', 200)->index();
            $table->date('birth_date')->nullable();
            $table->enum('gender', ['Laki-laki', 'Perempuan'])->default('Laki-laki');
            $table->string('village_name', 100)->default('Jiwan');
            $table->date('last_service_date')->nullable();
            $table->string('exam_result', 255);
            $table->string('cluster', 100)->default('Klaster 3 PTM');
            $table->enum('status', ['belum', 'selesai'])->default('belum')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tatalaksana_queues');
    }
};
