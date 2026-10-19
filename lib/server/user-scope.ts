import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { cookies } from 'next/headers';
import { USER_IDENTITY_COOKIE, USER_IDENTITY_PATTERN } from '@/lib/user-identity';

const userScope = new AsyncLocalStorage<string>();

export async function getUserScopeId(): Promise<string> {
  const active = userScope.getStore();
  if (active) return active;
  const token = (await cookies()).get(USER_IDENTITY_COOKIE)?.value;
  if (!token || !USER_IDENTITY_PATTERN.test(token)) {
    throw new Error('Missing user session');
  }
  return createHash('sha256').update(token).digest('hex');
}

export function runInUserScope<T>(id: string, work: () => T): T {
  if (!USER_IDENTITY_PATTERN.test(id)) throw new Error('Invalid user scope');
  return userScope.run(id, work);
}

export async function getUserDataDir(section: string): Promise<string> {
  return path.join(process.cwd(), 'data', 'users', await getUserScopeId(), section);
}
