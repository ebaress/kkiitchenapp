import { CloudUpload } from 'lucide-react';
import { useState } from 'react';
import { isConfigured, loadConfig, saveConfig } from '../services/githubSync';
import { useAppStore } from '../store/useAppStore';
import { Button, Field, Input, Sheet } from './ui';

/** Primer guardado: pide el token aquí mismo, sin ir a Configuración. */
function TokenSheet({ onDone, onClose }: { onDone(): void; onClose(): void }) {
  const [config, setConfig] = useState(loadConfig);
  const set = (k: keyof typeof config) => (e: { target: { value: string } }) => setConfig({ ...config, [k]: e.target.value.trim() });
  return (
    <Sheet title="Conectar con GitHub" onClose={onClose}>
      <form
        className="flex flex-col gap-3 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isConfigured(config)) return;
          saveConfig(config);
          onClose();
          onDone();
        }}
      >
        <p className="text-sm text-slate-500">
          Solo se pide una vez. Usa un token <strong>fine-grained</strong> de este repositorio con permiso <em>Contents: Read and write</em>. Se guarda únicamente en este dispositivo.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Usuario">{(a) => <Input {...a} value={config.owner} onChange={set('owner')} />}</Field>
          <Field label="Repositorio">{(a) => <Input {...a} value={config.repo} onChange={set('repo')} />}</Field>
        </div>
        <Field label="Token">{(a) => <Input {...a} type="password" autoComplete="off" placeholder="github_pat_…" value={config.token} onChange={set('token')} />}</Field>
        <Button type="submit" disabled={!isConfigured(config)}>Guardar y continuar</Button>
      </form>
    </Sheet>
  );
}

/** Barra fija: aparece cuando hay cambios sin guardar en el repositorio. */
export function SaveBar() {
  const { dirty, sync, saveToRepository } = useAppStore();
  const [asking, setAsking] = useState(false);
  if (!dirty && sync.state !== 'done' && sync.state !== 'error') return null;
  const working = sync.state === 'working';
  const save = () => (isConfigured(loadConfig()) ? void saveToRepository() : setAsking(true));
  return (
    <>
      <div role="status" className="sticky top-2 z-30 mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm shadow-sm">
        <span className={sync.state === 'error' ? 'text-red-700' : 'text-amber-900'}>{sync.message || 'Tienes cambios sin guardar en el repositorio.'}</span>
        {dirty && (
          <Button size="sm" disabled={working} onClick={save}>
            <CloudUpload size={16} /> {working ? 'Guardando…' : 'Guardar'}
          </Button>
        )}
      </div>
      {asking && <TokenSheet onClose={() => setAsking(false)} onDone={() => void saveToRepository()} />}
    </>
  );
}
