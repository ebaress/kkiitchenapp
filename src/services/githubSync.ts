import { fromTables, TABLE_NAMES, toTables, type Tables } from '../db/relational';
import { emptySettings } from '../db/defaults';
import type { AppData } from '../db/repository';

/** Sincronización con el repositorio: cada tabla es `public/db/<tabla>.json`. */
export interface GithubConfig {
  owner: string;
  repo: string;
  branch: string;
  /** Token personal (fine-grained) con permiso Contents: read & write solo sobre este repo. */
  token: string;
}

const KEY = 'kitchenstock.github';
const DB_DIR = 'public/db';
const API = 'https://api.github.com';

/** Si la app corre en `<owner>.github.io/<repo>/` se autodetecta el repositorio. */
export function defaultConfig(): GithubConfig {
  const host = window.location.hostname;
  const owner = host.endsWith('.github.io') ? host.split('.')[0] : 'ebaress';
  const repo = host.endsWith('.github.io') ? window.location.pathname.split('/')[1] || 'kkiitchenapp' : 'kkiitchenapp';
  return { owner, repo, branch: 'main', token: '' };
}

export function loadConfig(): GithubConfig {
  try {
    return { ...defaultConfig(), ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<GithubConfig>) };
  } catch {
    return defaultConfig();
  }
}
export const saveConfig = (c: GithubConfig) => localStorage.setItem(KEY, JSON.stringify(c));
export const isConfigured = (c: GithubConfig) => !!(c.token && c.owner && c.repo);

const serialize = (rows: unknown[]) => JSON.stringify(rows, null, 2) + '\n';

async function gh<T>(c: GithubConfig, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}/repos/${c.owner}/${c.repo}${path}`, {
    ...init,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const hint = res.status === 401 ? 'Token no válido o caducado' : res.status === 403 || res.status === 404 ? 'Sin permiso de escritura en el repositorio (revisa el token)' : `Error ${res.status}`;
    throw new Error(hint);
  }
  return (await res.json()) as T;
}

/**
 * Guarda todas las tablas en UN solo commit (Git Data API), de modo que se dispara
 * un único despliegue. Devuelve false si no había cambios.
 */
export async function saveToRepo(c: GithubConfig, data: AppData): Promise<boolean> {
  const tables = toTables(data);
  const ref = await gh<{ object: { sha: string } }>(c, `/git/ref/heads/${c.branch}`);
  const parent = await gh<{ tree: { sha: string } }>(c, `/git/commits/${ref.object.sha}`);
  const tree = await gh<{ sha: string }>(c, '/git/trees', {
    method: 'POST',
    body: JSON.stringify({
      base_tree: parent.tree.sha,
      tree: TABLE_NAMES.map((n) => ({ path: `${DB_DIR}/${n}.json`, mode: '100644', type: 'blob', content: serialize(tables[n]) })),
    }),
  });
  if (tree.sha === parent.tree.sha) return false;
  const commit = await gh<{ sha: string }>(c, '/git/commits', {
    method: 'POST',
    body: JSON.stringify({ message: `Actualizar datos desde KitchenStock (${new Date().toISOString()})`, tree: tree.sha, parents: [ref.object.sha] }),
  });
  await gh(c, `/git/refs/heads/${c.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
  return true;
}

/** Descarga las tablas publicadas junto con la app (siempre desde red, sin caché). */
export async function loadFromPublished(): Promise<AppData> {
  const tables = {} as Record<string, unknown[]>;
  await Promise.all(
    TABLE_NAMES.map(async (n) => {
      const res = await fetch(`${import.meta.env.BASE_URL}db/${n}.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`No se pudo descargar ${n}.json`);
      tables[n] = (await res.json()) as unknown[];
    }),
  );
  return fromTables(tables as unknown as Tables, emptySettings);
}
