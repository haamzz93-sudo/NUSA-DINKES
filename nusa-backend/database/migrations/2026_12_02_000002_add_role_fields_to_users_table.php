<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 30)->default('nakes')->after('email');
            $table->string('nik', 20)->nullable()->after('role');
            $table->string('jabatan', 100)->nullable()->after('nik');
            $table->string('faskes', 150)->default('Puskesmas Jiwan')->after('jabatan');
            $table->string('api_token', 80)->nullable()->unique()->after('remember_token');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'nik', 'jabatan', 'faskes', 'api_token']);
        });
    }
};
