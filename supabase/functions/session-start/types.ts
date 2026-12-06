export type ApiError = { error: { code: string; message: string } };
export type SessionRow = { id: string; user_id: string; planned_seconds: number; focus_seconds: number; completed: boolean };