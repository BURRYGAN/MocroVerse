<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tournament;
use App\Models\TournamentParticipant;
use Illuminate\Http\Request;

class TournamentController extends Controller
{
    private function transform(Tournament $t, ?int $userId): array
    {
        $participants = $t->relationLoaded('participants')
            ? $t->participants
            : $t->participants()->with('user:id,name,role')->get();

        $count = $participants->count();
        $max = (int) $t->max_participants;

        return [
            'id' => $t->id,
            'user_id' => $t->user_id,
            'organizer' => $t->user,
            'title' => $t->title,
            'game' => $t->game,
            'mode' => $t->mode,
            'format' => $t->format,
            'prize' => $t->prize,
            'description' => $t->description,
            'max_participants' => $max,
            'participants_count' => $count,
            'slots_left' => max(0, $max - $count),
            'starts_at' => $t->starts_at,
            'status' => $t->status,
            'created_at' => $t->created_at,
            'updated_at' => $t->updated_at,
            'participants' => $participants->map(fn ($p) => [
                'id' => $p->id,
                'user' => $p->user,
            ])->values(),
            'is_mine' => $userId === (int) $t->user_id,
            'joined_by_me' => $userId
                ? $participants->contains(fn ($p) => (int) $p->user_id === $userId)
                : false,
        ];
    }

    public function index(Request $request)
    {
        $userId = $request->user()?->id;

        $query = Tournament::with(['user:id,name,role', 'participants.user:id,name,role'])
            ->orderByRaw("FIELD(status, 'open', 'ongoing', 'completed', 'cancelled')")
            ->orderByDesc('created_at');

        if ($game = $request->query('game')) {
            $query->where('game', $game);
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($request->query('mine') === '1' && $userId) {
            $query->where('user_id', $userId);
        }

        $tournaments = $query->limit(100)->get();

        return response()->json(
            $tournaments->map(fn ($t) => $this->transform($t, $userId))->values()
        );
    }

    public function show(Request $request, $id)
    {
        $tournament = Tournament::with(['user:id,name,role', 'participants.user:id,name,role'])
            ->findOrFail($id);

        return response()->json($this->transform($tournament, $request->user()?->id));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => 'required|string|max:120',
            'game' => 'required|string|max:60',
            'mode' => 'nullable|string|max:60',
            'format' => 'nullable|string|max:60',
            'prize' => 'nullable|string|max:60',
            'description' => 'nullable|string|max:1000',
            'max_participants' => 'required|integer|min:2|max:256',
            'starts_at' => 'nullable|date',
        ]);

        $tournament = Tournament::create([
            'user_id' => $request->user()->id,
            'title' => $data['title'],
            'game' => $data['game'],
            'mode' => $data['mode'] ?? null,
            'format' => $data['format'] ?? null,
            'prize' => $data['prize'] ?? null,
            'description' => $data['description'] ?? null,
            'max_participants' => $data['max_participants'],
            'starts_at' => $data['starts_at'] ?? null,
            'status' => 'open',
        ]);

        $tournament->load(['user:id,name,role', 'participants.user:id,name,role']);

        return response()->json([
            'message' => 'Tournament created',
            'tournament' => $this->transform($tournament, $request->user()->id),
        ], 201);
    }

    public function join(Request $request, $id)
    {
        $tournament = Tournament::with('participants')->findOrFail($id);
        $userId = $request->user()->id;

        if ($tournament->status !== 'open') {
            return response()->json(['message' => 'Registration is closed.'], 422);
        }
        if ($tournament->participants->count() >= (int) $tournament->max_participants) {
            return response()->json(['message' => 'Tournament is full.'], 422);
        }
        if ($tournament->participants->contains(fn ($p) => (int) $p->user_id === (int) $userId)) {
            return response()->json(['message' => 'You already registered.'], 422);
        }

        TournamentParticipant::create([
            'tournament_id' => $tournament->id,
            'user_id' => $userId,
        ]);

        $tournament->load(['user:id,name,role', 'participants.user:id,name,role']);

        return response()->json([
            'message' => 'Registered',
            'tournament' => $this->transform($tournament, $userId),
        ]);
    }

    public function leave(Request $request, $id)
    {
        $tournament = Tournament::findOrFail($id);
        $userId = $request->user()->id;

        $signup = TournamentParticipant::where('tournament_id', $tournament->id)
            ->where('user_id', $userId)
            ->first();

        if (! $signup) {
            return response()->json(['message' => 'You are not registered.'], 422);
        }
        if (! in_array($tournament->status, ['open'], true)) {
            return response()->json([
                'message' => 'You can only leave before the tournament starts.',
            ], 422);
        }

        $signup->delete();

        $tournament->load(['user:id,name,role', 'participants.user:id,name,role']);

        return response()->json([
            'message' => 'Left the tournament',
            'tournament' => $this->transform($tournament, $userId),
        ]);
    }

    public function updateStatus(Request $request, $id)
    {
        $tournament = Tournament::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $data = $request->validate([
            'status' => 'required|in:open,ongoing,completed,cancelled',
        ]);

        $tournament->update(['status' => $data['status']]);

        $tournament->load(['user:id,name,role', 'participants.user:id,name,role']);

        return response()->json([
            'message' => 'Tournament updated',
            'tournament' => $this->transform($tournament, $request->user()->id),
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $tournament = Tournament::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $tournament->delete();

        return response()->json(['message' => 'Tournament deleted']);
    }
}
