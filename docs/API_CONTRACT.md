# API Contract

## Conventions
All endpoints accept JSON, return JSON, validate input, apply CORS allowlists, and return structured errors. Never expose YouTube keys or service-role credentials to the browser.

## Error shape
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid request", "requestId": "uuid" } }
```

## Error codes

| HTTP | Code | Meaning |
|---:|---|---|
| 400 | VALIDATION_ERROR | Request failed schema validation |
| 401 | UNAUTHENTICATED | Missing or invalid Supabase JWT |
| 403 | FORBIDDEN | User is not allowed to access resource |
| 404 | NOT_FOUND | Resource not found |
| 429 | RATE_LIMITED | Request quota exceeded |
| 502 | UPSTREAM_ERROR | YouTube/provider request failed |
| 500 | INTERNAL_ERROR | Unexpected server error |

## Routes

- `GET /api/health`: reports application readiness without exposing secrets.
- `GET /api/yt-proxy?resource=playlistItems|videos|search&id=...`: requires JWT; playlist ID or query is validated; response contains provider data and cache metadata.
- `POST /api/session-start`: accepts `{ plannedSeconds: integer(60..10800), subject: string(max 80) }`.
- `POST /api/session-end`: accepts `{ sessionId: uuid, focusSeconds: integer(0..10800), completed: boolean }`.

Rate limits are enforced server-side. YouTube requests use per-user quotas and a shared upstream quota; exact limits are configured in deployment environment. Unconfigured rate-limit storage fails closed for privileged operations.
