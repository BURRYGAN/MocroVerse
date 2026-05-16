# MocroVerse

Moroccan gaming social platform — React + Vite frontend, Laravel backend, Laravel Reverb for realtime.

## Running locally

You need **three** processes running side by side:

```bash
# 1. Laravel API
cd backend
php artisan serve            # http://localhost:8000

# 2. Laravel Reverb WebSocket server (required for realtime chat / reels updates)
cd backend
php artisan reverb:start     # ws://localhost:8080

# 3. Vite dev server
npm run dev                  # http://localhost:5173
```

If you skip step 2 the app still works, but live messages will only appear after a refresh.

### Environment

Copy `.env.example` → `.env` in both the project root (frontend) and `backend/` (backend). The frontend's `VITE_REVERB_*` values must match the backend's `REVERB_*` values.

### Useful commands

```bash
# Backend
php artisan migrate
php artisan config:clear && php artisan cache:clear && php artisan route:clear
php artisan reverb:start --debug   # verbose WebSocket log

# Frontend
npm run dev
npm run build
npm run lint
```
