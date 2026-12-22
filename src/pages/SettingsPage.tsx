import { CloudDownload, CloudUpload, Download } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, Field, Input, PageHeader } from '../components/ui';
import { loadConfig, saveConfig } from '../services/githubSync';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useAppStore } from '../store/useAppStore';

export function SettingsPage() {
  const s = useAppStore();
  const install = usePwaInstall();
  const [gh, setGh] = useState(loadConfig);
  const setGhField = (k: keyof typeof gh) => (e: { target: { value: string } }) => {
    const next = { ...gh, [k]: e.target.value.trim() };
    setGh(next);
    saveConfig(next);
  };

  const exportData = () => {
    const { products, recipes, shoppingLists, mealPlan, settings } = s;
    const blob = new Blob([JSON.stringify({ products, recipes, shoppingLists, mealPlan, settings }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kitchenstock-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <PageHeader title="Configuración" />
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4 p-4">
          <Field label="Avisar de caducidad con (días)" hint="Los productos que caduquen antes aparecerán como próximos a caducar">
            {(a) => (
              <Input {...a} type="number" min="0" max="30" value={s.settings.expiryWarningDays} onChange={(e) => s.updateSettings({ expiryWarningDays: Math.max(0, Number(e.target.value) || 0) })} className="max-w-32" />
            )}
          </Field>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={s.settings.autoUpdateStockOnPurchase} onChange={(e) => s.updateSettings({ autoUpdateStockOnPurchase: e.target.checked })} />
            Sumar al stock al marcar un producto como comprado
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={s.settings.showBaseData} onChange={(e) => s.updateSettings({ showBaseData: e.target.checked })} />
            Mostrar datos base (productos y recetas de ejemplo incluidos en la app)
          </label>
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <h2 className="font-semibold">Guardar en el repositorio (GitHub)</h2>
          <p className="text-sm text-slate-500">
            «Guardar» escribe tus datos como tablas JSON en <code>public/db/</code> del repositorio (un commit) y la web se vuelve a desplegar sola.
            Usa un token <strong>fine-grained</strong> limitado a este repo con permiso <em>Contents: Read and write</em>. Se guarda solo en este dispositivo.
            Ojo: si el repositorio es público, los datos también lo son.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Usuario">{(a) => <Input {...a} value={gh.owner} onChange={setGhField('owner')} />}</Field>
            <Field label="Repositorio">{(a) => <Input {...a} value={gh.repo} onChange={setGhField('repo')} />}</Field>
            <Field label="Rama">{(a) => <Input {...a} value={gh.branch} onChange={setGhField('branch')} />}</Field>
            <Field label="Token">{(a) => <Input {...a} type="password" autoComplete="off" value={gh.token} onChange={setGhField('token')} placeholder="github_pat_…" />}</Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!gh.token || s.sync.state === 'working'} onClick={() => void s.saveToRepository()}><CloudUpload size={16} /> Guardar en el repositorio</Button>
            <Button variant="secondary" disabled={s.sync.state === 'working'} onClick={() => window.confirm('Se sustituirán los datos de este dispositivo por los del repositorio. ¿Continuar?') && void s.loadFromRepository()}>
              <CloudDownload size={16} /> Cargar desde el repositorio
            </Button>
          </div>
          {s.sync.message && <p role="status" className={`text-sm ${s.sync.state === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{s.sync.message}</p>}
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <h2 className="font-semibold">Datos</h2>
          <p className="text-sm text-slate-500">Todo se guarda en este dispositivo (IndexedDB) y funciona sin conexión.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={exportData}><Download size={16} /> Exportar copia (JSON)</Button>
            {install && <Button variant="secondary" onClick={install}>Instalar aplicación</Button>}
            <Button variant="secondary" onClick={() => window.confirm('Se perderán tus cambios y se restaurarán los datos de demostración. ¿Continuar?') && void s.resetDemoData()}>
              Restaurar datos de demostración
            </Button>
            <Button variant="danger" onClick={() => window.confirm('Se borrarán todos los productos y recetas. ¿Continuar?') && void s.clearAllData()}>
              Borrar todo
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
