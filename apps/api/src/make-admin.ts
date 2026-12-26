// Gives an existing account staff access: npm run make-admin -w @noire/api -- person@example.com
import { eq } from 'drizzle-orm';
import { openDb } from './db.ts';
import { readEnv } from './env.ts';
import { users } from './schema.ts';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error('Usage: make-admin <email of an existing account>');
const { db, close } = await openDb(readEnv());
const done = await db.update(users).set({ role: 'admin' }).where(eq(users.email, email)).returning({ email: users.email });
console.log(done.length ? `${email} can now open /admin` : `No account uses ${email}. Register it on the site first.`);
await close();
