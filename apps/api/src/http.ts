import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { z } from 'zod';
import type { Db } from './db.ts';
import type { Env } from './env.ts';
import type { Mailer } from './mail.ts';
import type { Payments } from './payments.ts';

export interface User { id: string; email: string; name: string; role: 'customer' | 'admin' }
export type App = { Variables: { env: Env; db: Db; mail: Mailer | null; payments: Payments | null; user: User | null; requestId: string } };
export type Ctx = Context<App>;

export class ApiError extends HTTPException {
  code: string; extra?: object;
  constructor(status: ContentfulStatusCode, code: string, message: string, extra?: object) { super(status, { message }); this.code = code; this.extra = extra; }
}
export function fail(status: ContentfulStatusCode, code: string, message: string, extra?: object): never { throw new ApiError(status, code, message, extra); }

/** Parses a JSON body, or answers 422 with one message per field. */
export async function body<T extends z.ZodType>(c: Ctx, schema: T): Promise<z.infer<T>> {
  const raw = await c.req.json().catch(() => fail(400, 'bad_json', 'The request body is not valid JSON.'));
  const r = schema.safeParse(raw);
  if (r.success) return r.data;
  const fields: Record<string, string> = {};
  for (const i of r.error.issues) fields[i.path.join('.') || '_'] ??= i.message;
  fail(422, 'invalid', Object.values(fields)[0]!, { fields });
}
export const me = (c: Ctx) => c.get('user') ?? fail(401, 'signed_out', 'Sign in to continue.');
export const uuidParam = (c: Ctx, name = 'id') => { const v = c.req.param(name) ?? ''; return /^[0-9a-f-]{36}$/i.test(v) ? v : fail(404, 'not_found', 'Not found.'); };
