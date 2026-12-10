<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tbc_screenings', function (Blueprint $table) {
            if (!Schema::hasColumn('tbc_screenings', 'xray_detail_json')) {
                $table->json('xray_detail_json')->nullable()->after('findings_json');
            }
            if (!Schema::hasColumn('tbc_screenings', 'doctor_feedback')) {
                $table->string('doctor_feedback', 40)->nullable()->after('satusehat_status');
            }
            if (!Schema::hasColumn('tbc_screenings', 'doctor_notes')) {
                $table->text('doctor_notes')->nullable()->after('doctor_feedback');
            }
            if (!Schema::hasColumn('tbc_screenings', 'verified_by')) {
                $table->string('verified_by', 120)->nullable()->after('doctor_notes');
            }
        });
    }

    public function down(): void
    {
        Schema::table('tbc_screenings', function (Blueprint $table) {
            $cols = array_filter(
                ['xray_detail_json', 'doctor_feedback', 'doctor_notes', 'verified_by'],
                fn ($c) => Schema::hasColumn('tbc_screenings', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
