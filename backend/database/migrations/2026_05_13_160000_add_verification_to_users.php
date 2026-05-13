<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'is_verified')) {
                $table->boolean('is_verified')->default(false)->after('password');
            }
            if (! Schema::hasColumn('users', 'verification_token')) {
                $table->string('verification_token', 80)->nullable()->after('is_verified');
                $table->index('verification_token');
            }
        });

        // Existing users predate this feature; mark them verified so the
        // verification gate on /login doesn't lock everyone out at once.
        DB::table('users')->update(['is_verified' => true]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'verification_token')) {
                $table->dropIndex(['verification_token']);
                $table->dropColumn('verification_token');
            }
            if (Schema::hasColumn('users', 'is_verified')) {
                $table->dropColumn('is_verified');
            }
        });
    }
};
