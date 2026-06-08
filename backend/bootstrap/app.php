<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Support\Facades\Event;
use SocialiteProviders\Manager\SocialiteWasCalled;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
    )
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        ['middleware' => ['auth:sanctum']],
    )
    ->withMiddleware(function ($middleware) {
    $middleware->alias([
        'role' => \App\Http\Middleware\RoleMiddleware::class,
        'cache.headers' => \App\Http\Middleware\CacheResponseHeaders::class,
    ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })
    ->booted(function () {
        Event::listen(SocialiteWasCalled::class, [
            \SocialiteProviders\Discord\DiscordExtendSocialite::class,
            'handle',
        ]);
        // socialiteproviders/steam — registers the `steam` driver with the
        // Socialite Manager so `Socialite::driver('steam')` resolves. GitHub
        // is built into laravel/socialite and needs no extension here.
        Event::listen(SocialiteWasCalled::class, [
            \SocialiteProviders\Steam\SteamExtendSocialite::class,
            'handle',
        ]);
    })
    ->create();
