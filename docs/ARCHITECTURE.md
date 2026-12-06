# FocusFlow Ultra v4.0 Architecture

## System diagram
```mermaid
flowchart TD
 U[Browser / PWA] --> R[React + TypeScript]
 R <--> I[IndexedDB / Offline Queue]
 R <--> S[Supabase Auth + Postgres]
 R <--> RT[Supabase Realtime]
 R --> V[Vercel Edge / API]
 V --> Y[YouTube Data API]
 V --> S
```

## Data flow
The Bengali-first React app runs the timer locally so guest mode works offline. Signed-in records synchronize with Supabase. YouTube Data API credentials remain server-side and browser requests go through Vercel. PostgreSQL is the durable source of truth; Realtime carries active-device updates.

## Authentication
Supabase Auth supports magic links and Google OAuth. Guest mode stores data on-device and does not upload it without explicit migration consent.

## Cross-device sync
Realtime Presence reports active devices; Broadcast carries short-lived timer events. Durable session rows and server timestamps resolve conflicts. A sub-500ms target is best-effort, not an SLA.

## Offline-first
IndexedDB stores timer state and pending operations. Workbox caches the app shell. Background Sync is used where supported; otherwise sync resumes on app launch or connectivity restoration.

## Security
Publishable keys only in the browser; service-role credentials remain server-side. RLS protects every user-owned table. Authorization uses auth.uid(), not editable user metadata. API inputs are validated, rate-limited and CORS-restricted. Vercel applies security headers.

## Performance budget
Initial JS <100KB gzipped, total JS <200KB gzipped, LCP <2.5s, INP <200ms, CLS <0.1, TTFB <200ms target. These are budgets, not guarantees; measure on production devices and networks.

## Cost model
Provider plan, compute, bandwidth, email, YouTube quota and monitoring determine actual costs. Reuse of the existing connected Supabase project avoids creating a new project initially. No fixed monthly estimate is guaranteed.
