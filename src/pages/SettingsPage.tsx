import { Download } from 'lucide-react';
import { Button, Card, Field, Input, PageHeader } from '../components/ui';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useAppStore } from '../store/useAppStore';

export function SettingsPage() {
  const s = useAppStore();
  const install = usePwaInstall();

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
