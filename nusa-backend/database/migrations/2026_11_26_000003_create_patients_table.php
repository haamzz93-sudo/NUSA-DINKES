<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->string('nik', 16)->unique()->nullable();
            $table->string('ihs_id', 50)->index()->nullable();
            $table->string('name', 200)->index();
            $table->date('birth_date')->nullable()->index();
            $table->enum('gender', ['Laki-laki', 'Perempuan'])->default('Laki-laki');
            $table->foreignId('village_id')->nullable()->constrained('villages')->nullOnDelete();
            $table->string('village_name', 100)->nullable();
            $table->string('rt_rw', 20)->nullable();
            $table->text('address_line')->nullable();
            $table->boolean('is_verified_ktp')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patients');
    }
};
