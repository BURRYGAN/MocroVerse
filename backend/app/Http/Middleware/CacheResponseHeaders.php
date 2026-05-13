<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CacheResponseHeaders
{
    public function handle(Request $request, Closure $next, int $maxAge = 30): Response
    {
        /** @var Response $response */
        $response = $next($request);

        // Only safe + successful GETs benefit from caching headers.
        if ($request->isMethod('GET')
            && $response->isSuccessful()
            && ! $response->headers->has('Cache-Control')
        ) {
            $response->headers->set(
                'Cache-Control',
                "private, max-age={$maxAge}"
            );
        }

        return $response;
    }
}
