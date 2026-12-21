import { CloudUpload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isConfigured, loadConfig } from '../services/githubSync';
import { useAppStore } from '../store/useAppStore';
import { Button } from './ui';

/** Barra fija: aparece cuando hay cambios sin guardar en el repositorio. */
export function SaveBar() {
  const { dirty, sync, saveToRepository } = useAppStore();
  const configured = isConfigured(loadConfig());
  if (!dirty && sync.state !== 'done' && sync.state !== 'error') return null;
  const working = sync.state === 'working';
  return (
    <div role="status" className="sticky top-2 z-30 mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm shadow-sm">
      <span className={sync.state === 'error' ? 'text-red-700' : 'text-amber-900'}>
        {sync.message || (configured ? 'Tienes cambios sin guardar en el repositorio.' : 'Cambios solo en este dispositivo. Configura GitHub para guardarlos en el repositorio.')}
      </span>
      {dirty && (configured ? (
        <Button size="sm" disabled={working} onClick={() => void saveToRepository()}>
          <CloudUpload size={16} /> {working ? 'Guardando…' : 'Guardar'}
        </Button>
      ) : (
        <Link to="/ajustes" className="shrink-0 font-medium underline">Configurar</Link>
      ))}
    </div>
  );
}
