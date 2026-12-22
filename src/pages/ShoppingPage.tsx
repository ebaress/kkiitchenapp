import { Archive, Copy, Download, History, RefreshCw, Share2, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, EmptyState, PageHeader, Sheet } from '../components/ui';
import { AddItemForm } from '../features/shopping-list/AddItemForm';
import { ShoppingItemRow } from '../features/shopping-list/ShoppingItemRow';
import { groupByCategory } from '../services/shoppingService';
import { listToHtml, listToText } from '../services/shoppingExport';
import type { ShoppingList } from '../types';
import { selectActiveList, useAppStore } from '../store/useAppStore';

async function share(list: ShoppingList) {
  const text = listToText(list);
  if (navigator.share) {
    try {
      await navigator.share({ title: list.name, text });
    } catch {
      /* el usuario canceló */
    }
  } else {
    await navigator.clipboard?.writeText(text);
    window.alert('Lista copiada al portapapeles.');
  }
}

async function shareChecklist(list: ShoppingList) {
  const file = new File([listToHtml(list)], `${list.name.replace(/[^\w-]+/g, '_')}.html`, { type: 'text/html' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ title: list.name, files: [file] });
    } catch {
      /* el usuario canceló */
    }
    return;
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  URL.revokeObjectURL(url);
}

function ExportButtons({ list }: { list: ShoppingList }) {
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => void shareChecklist(list)}><Download size={14} /> Lista para tachar (HTML)</Button>
      <Button size="sm" variant="secondary" onClick={() => void share(list)}><Share2 size={14} /> Texto</Button>
      <Button size="sm" variant="secondary" aria-label="Copiar texto" onClick={() => void navigator.clipboard?.writeText(listToText(list))}><Copy size={14} /></Button>
    </>
  );
}

export function ShoppingPage() {
  const store = useAppStore();
  const list = useAppStore(selectActiveList);
  const [history, setHistory] = useState(false);
  const archived = store.shoppingLists.filter((l) => l.archived).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pending = list?.items.filter((i) => !i.checked) ?? [];
  const done = list?.items.filter((i) => i.checked) ?? [];

  return (
    <>
      <PageHeader
        title="Lista de la compra"
        subtitle={list ? `${pending.length} pendientes · ${done.length} comprados` : 'Genérala desde tu inventario'}
        actions={
          <Button variant="secondary" onClick={() => setHistory(true)}>
            <History size={18} /> Historial{archived.length > 0 && ` (${archived.length})`}
          </Button>
        }
      />
      <div className="mb-4 flex gap-2">
        <Button className="flex-1" onClick={store.generateShoppingList}>
          <RefreshCw size={18} /> Generar desde el stock
        </Button>
        {list && list.items.length > 0 && (
          <Button
            variant="secondary"
            onClick={() => window.confirm('¿Guardar esta lista en el historial y empezar una nueva?') && store.archiveShoppingList()}
          >
            <Archive size={18} /> <span className="hidden sm:inline">Guardar y cerrar</span>
          </Button>
        )}
      </div>
      {list && list.items.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">Enviar lista:</span>
          <ExportButtons list={list} />
        </div>
      )}
      <AddItemForm onAdd={(r) => store.addShoppingRequirements([r], 'manual')} />

      {!list || list.items.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={40} />}
          title="La lista está vacía"
          text="Pulsa «Generar desde el stock» para añadir los productos por debajo del mínimo, o añade productos a mano."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {groupByCategory(pending).map(([category, items]) => (
            <section key={category} aria-label={category}>
              <h2 className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{category}</h2>
              <Card>
                <ul className="divide-y divide-slate-100">
                  {items.map((i) => (
                    <ShoppingItemRow
                      key={i.id}
                      item={i}
                      onToggle={() => store.toggleShoppingItem(i.id)}
                      onQuantity={(q) => store.updateShoppingItem(i.id, { quantity: q })}
                      onRemove={() => store.removeShoppingItem(i.id)}
                    />
                  ))}
                </ul>
              </Card>
            </section>
          ))}
          {done.length > 0 && (
            <section aria-label="Comprados">
              <h2 className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Comprados</h2>
              <Card>
                <ul className="divide-y divide-slate-100">
                  {done.map((i) => (
                    <ShoppingItemRow key={i.id} item={i} onToggle={() => store.toggleShoppingItem(i.id)} onQuantity={() => {}} onRemove={() => store.removeShoppingItem(i.id)} />
                  ))}
                </ul>
              </Card>
              <p className="mt-2 px-1 text-xs text-slate-500">
                {store.settings.autoUpdateStockOnPurchase ? 'Los productos comprados se han sumado a tu stock.' : 'La actualización automática del stock está desactivada (Configuración).'}
              </p>
            </section>
          )}
        </div>
      )}

      {history && (
        <Sheet title="Listas anteriores" onClose={() => setHistory(false)}>
          {archived.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Aún no has guardado ninguna lista.</p>
          ) : (
            <ul className="flex flex-col gap-2 pb-2">
              {archived.map((l) => (
                <li key={l.id} className="rounded-xl border border-slate-200 p-3">
                  <p className="font-medium">{l.name}</p>
                  <p className="text-xs text-slate-500">{new Date(l.createdAt).toLocaleDateString('es-ES')} · {l.items.filter((i) => i.checked).length}/{l.items.length} comprados: {l.items.slice(0, 5).map((i) => i.name).join(', ')}{l.items.length > 5 && '…'}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => { store.restoreShoppingList(l.id); setHistory(false); }}>Reabrir</Button>
                    <ExportButtons list={l} />
                    <Button size="sm" variant="ghost" onClick={() => window.confirm('¿Eliminar esta lista?') && store.deleteShoppingList(l.id)}>Eliminar</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}
    </>
  );
}
