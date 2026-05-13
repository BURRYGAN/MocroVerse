<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->addIndex('messages', 'messages_sender_id_index', ['sender_id']);
        $this->addIndex('messages', 'messages_receiver_id_index', ['receiver_id']);
        $this->addIndex('messages', 'messages_pair_created_index', ['sender_id', 'receiver_id', 'created_at']);

        $this->addIndex('friends', 'friends_sender_id_index', ['sender_id']);
        $this->addIndex('friends', 'friends_receiver_id_index', ['receiver_id']);
        $this->addIndex('friends', 'friends_status_index', ['status']);

        $this->addIndex('notifications', 'notifications_user_id_index', ['user_id']);
        $this->addIndex('notifications', 'notifications_user_is_read_index', ['user_id', 'is_read']);
    }

    public function down(): void
    {
        $this->dropIndex('messages', 'messages_sender_id_index');
        $this->dropIndex('messages', 'messages_receiver_id_index');
        $this->dropIndex('messages', 'messages_pair_created_index');

        $this->dropIndex('friends', 'friends_sender_id_index');
        $this->dropIndex('friends', 'friends_receiver_id_index');
        $this->dropIndex('friends', 'friends_status_index');

        $this->dropIndex('notifications', 'notifications_user_id_index');
        $this->dropIndex('notifications', 'notifications_user_is_read_index');
    }

    private function addIndex(string $table, string $name, array $columns): void
    {
        if (! Schema::hasTable($table)) {
            return;
        }
        foreach ($columns as $col) {
            if (! Schema::hasColumn($table, $col)) {
                return;
            }
        }
        if ($this->indexExists($table, $name)) {
            return;
        }
        Schema::table($table, function (Blueprint $t) use ($columns, $name) {
            $t->index($columns, $name);
        });
    }

    private function dropIndex(string $table, string $name): void
    {
        if (! Schema::hasTable($table) || ! $this->indexExists($table, $name)) {
            return;
        }
        Schema::table($table, function (Blueprint $t) use ($name) {
            $t->dropIndex($name);
        });
    }

    private function indexExists(string $table, string $name): bool
    {
        $driver = Schema::getConnection()->getDriverName();
        if ($driver === 'mysql' || $driver === 'mariadb') {
            $rows = DB::select(
                "SHOW INDEX FROM `{$table}` WHERE Key_name = ?",
                [$name]
            );
            return count($rows) > 0;
        }
        // Other drivers: rely on Doctrine schema manager via Schema::getIndexes() if available.
        if (method_exists(Schema::class, 'getIndexes')) {
            $indexes = Schema::getIndexes($table);
            foreach ($indexes as $idx) {
                if (($idx['name'] ?? null) === $name) {
                    return true;
                }
            }
        }
        return false;
    }
};
