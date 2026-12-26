export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  ASSETS?: Fetcher;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
}

export type Role = 'farmer' | 'admin';

export interface AuthContext {
  role: Role;
  userId: string;
  name: string;
  email: string;
}
