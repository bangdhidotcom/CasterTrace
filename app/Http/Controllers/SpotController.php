<?php

namespace App\Http\Controllers;

use App\Models\Spot;
use Illuminate\Http\Request;

class SpotController extends Controller
{
    public function index(Request $request)
    {
        $query = Spot::query();

        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->has('category')) {
            $query->where('category', $request->input('category'));
        }

        $sortBy = $request->input('sort_by', 'created_at');
        $order = $request->input('order', 'desc');

        $allowedSorts = ['name', 'price', 'created_at', 'id'];
        if (in_array($sortBy, $allowedSorts)) {
            $query->orderBy($sortBy, $order);
        }

        $limit = $request->input('limit', 10);

        $spots = $query->paginate($limit);

        return response()->json($spots);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'location' => 'required|string',
            'category' => 'required|in:indoor,outdoor,semi_outdoor',
            'price' => 'nullable|integer',
            'image' => 'nullable|string'
        ]);

        $spot = Spot::create($validated);

        return response()->json([
            'message' => 'Spot berhasil ditambahkan',
            'data' => $spot
        ], 201);
    }

    public function show(string $id)
    {
        $spot = Spot::find($id);

        if (!$spot) {
            return response()->json(['message' => 'Spot tidak ditemukan'], 404);
        }

        return response()->json(['data' => $spot]);
    }

    public function update(Request $request, string $id)
    {
        $spot = Spot::find($id);

        if (!$spot) {
            return response()->json(['message' => 'Spot tidak ditemukan'], 404);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'location' => 'sometimes|string',
            'category' => 'sometimes|in:indoor,outdoor,semi_outdoor',
            'price' => 'nullable|integer',
            'image' => 'nullable|string'
        ]);

        $spot->update($validated);

        return response()->json([
            'message' => 'Spot berhasil diupdate',
            'data' => $spot
        ]);
    }

    public function destroy(string $id)
    {
        $spot = Spot::find($id);

        if (!$spot) {
            return response()->json(['message' => 'Spot tidak ditemukan'], 404);
        }

        $spot->delete();

        return response()->json(['message' => 'Spot berhasil dihapus sementara']);
    }
}
