export type ApiError = { error: { code: string; message: string } };
export type SessionRow = { id: string; focus_seconds: number; ended_at: string | null; completed: boolean };