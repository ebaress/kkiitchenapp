import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildSeedData } from '../db/seed';
import { saveToRepo } from './githubSync';

const config = { owner: 'o', repo: 'r', branch: 'main', token: 't' };

function mockApi(sameTree: boolean) {
  const calls: { url: string; method: string; body?: any }[] = [];
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(init.body as string) : undefined;
    calls.push({ url, method, body });
    const json = url.includes('/git/ref/') ? { object: { sha: 'c0' } }
      : url.includes('/git/commits/') ? { tree: { sha: 'tree0' } }
      : url.endsWith('/git/trees') ? { sha: sameTree ? 'tree0' : 'tree1' }
      : { sha: 'c1' };
    return { ok: true, status: 200, json: async () => json };
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe('guardado en el repositorio', () => {
  it('hace un único commit con todas las tablas y actualiza la rama', async () => {
    const calls = mockApi(false);
    expect(await saveToRepo(config, buildSeedData())).toBe(true);
    const tree = calls.find((c) => c.url.endsWith('/git/trees'))!;
    expect(tree.body.tree.map((t: { path: string }) => t.path)).toContain('public/db/products.json');
    expect(calls.filter((c) => c.url.endsWith('/git/commits'))).toHaveLength(1);
    expect(calls.at(-1)).toMatchObject({ method: 'PATCH', body: { sha: 'c1' } });
  });
  it('no crea commit si no hay cambios', async () => {
    const calls = mockApi(true);
    expect(await saveToRepo(config, buildSeedData())).toBe(false);
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false);
  });
});
