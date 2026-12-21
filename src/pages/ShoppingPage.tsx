import { Archive, History, RefreshCw, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, EmptyState, PageHeader, Sheet } from '../components/ui';
import { AddItemForm } from '../features/shopping-list/AddItemForm';
import { ShoppingItemRow } from '../features/shopping-list/ShoppingItemRow';
import { groupByCategory } from '../services/shoppingService';
import { selectActiveList, useAppStore } from '../store/useAppStore';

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
          <Button variant="secondary" aria-label="Listas anteriores" onClick={() => setHistory(true)}>
            <History size={18} />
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
                  <p className="text-xs text-slate-500">{l.items.length} productos: {l.items.slice(0, 5).map((i) => i.name).join(', ')}{l.items.length > 5 && '…'}</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => { store.restoreShoppingList(l.id); setHistory(false); }}>Reabrir</Button>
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
