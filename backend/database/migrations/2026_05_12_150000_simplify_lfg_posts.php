<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lfg_posts', function (Blueprint $table) {
            if (Schema::hasColumn('lfg_posts', 'city')) {
                $table->dropIndex(['city']);
                $table->dropColumn('city');
            }
            if (Schema::hasColumn('lfg_posts', 'availability')) {
                $table->dropColumn('availability');
            }
            if (! Schema::hasColumn('lfg_posts', 'party_code')) {
                $table->string('party_code', 32)->nullable()->after('rank');
            }
        });
    }

    public function down(): void
    {
        Schema::table('lfg_posts', function (Blueprint $table) {
            if (Schema::hasColumn('lfg_posts', 'party_code')) {
                $table->dropColumn('party_code');
            }
            if (! Schema::hasColumn('lfg_posts', 'city')) {
                $table->string('city')->nullable()->after('rank');
                $table->index('city');
            }
            if (! Schema::hasColumn('lfg_posts', 'availability')) {
                $table->string('availability')->nullable()->after('description');
            }
        });
    }
};
