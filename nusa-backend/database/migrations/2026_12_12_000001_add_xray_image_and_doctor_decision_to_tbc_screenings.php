<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tbc_screenings', function (Blueprint $table) {
            if (!Schema::hasColumn('tbc_screenings', 'xray_image_path')) {
                $table->string('xray_image_path', 255)->nullable()->after('xray_detail_json');
            }
            if (!Schema::hasColumn('tbc_screenings', 'doctor_corrected_result')) {
                $table->string('doctor_corrected_result', 100)->nullable()->after('doctor_feedback');
            }
        });

        User::firstOrCreate(
            ['email' => 'dokter.paru@rsud.madiun.go.id'],
            [
                'name' => 'dr. Spesialis Paru, Sp.P',
                'password' => Hash::make('password123'),
                'role' => 'dokter_paru',
                'jabatan' => 'Dokter Spesialis Paru',
                'faskes' => 'RSUD Kab. Madiun',
            ]
        );
    }

    public function down(): void
    {
        Schema::table('tbc_screenings', function (Blueprint $table) {
            $cols = array_filter(
                ['xray_image_path', 'doctor_corrected_result'],
                fn ($c) => Schema::hasColumn('tbc_screenings', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
