<?php

namespace App\Http\Middleware;

use App\Http\Controllers\Api\V1\AuthController;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireNusaAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = AuthController::resolveTokenUser($request);
        if (!$user) {
            return response()->json([
                'message' => 'Akses ditolak. Wajib login terlebih dahulu untuk mengakses data & agent NUSA Sehati.',
            ], 401);
        }

        $request->attributes->set('nusa_user', $user);
        return $next($request);
    }
}

