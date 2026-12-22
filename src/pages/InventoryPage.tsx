import { Eye, EyeOff, Package, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, EmptyState, Input, PageHeader, Select } from '../components/ui';
import { ProductForm } from '../features/inventory/ProductForm';
import { ProductRow } from '../features/inventory/ProductRow';
import { QuickAdjustSheet } from '../features/inventory/QuickAdjustSheet';
import { STATUS_LABELS } from '../features/inventory/StockBadge';
import { useCategories, useLocations, useVisibleProducts } from '../hooks/useKitchen';
import { isVisible } from '../services/visibility';
import { filterAndSortProducts, type ProductFilters, type SortKey } from '../services/stockService';
import { useAppStore } from '../store/useAppStore';
import type { Product, StockStatus } from '../types';

export function InventoryPage() {
  const { products, settings, saveProduct, deleteProduct, adjustProduct, setProductQuantity } = useAppStore();
  const categories = useCategories();
  const locations = useLocations();
  const [filters, setFilters] = useState<ProductFilters>({ sort: 'status' });
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [quickId, setQuickId] = useState<string | null>(null);

  const shown = useVisibleProducts();
  const hiddenCount = products.length - shown.length;
  const visible = useMemo(() => filterAndSortProducts(showHidden ? products : shown, filters), [showHidden, products, shown, filters]);
  const quick = products.find((p) => p.id === quickId);
  const set = <K extends keyof ProductFilters>(k: K, v: ProductFilters[K]) => setFilters({ ...filters, [k]: v });

  return (
    <>
      <PageHeader
        title="Mi stock"
        subtitle={`${shown.length} productos`}
        actions={<Button onClick={() => setEditing('new')}><Plus size={18} /> <span className="hidden sm:inline">Añadir</span></Button>}
      />
      <div className="relative mb-3">
        <Search size={18} className="pointer-events-none absolute left-3 top-3 text-slate-400" aria-hidden />
        <Input aria-label="Buscar producto" type="search" placeholder="Buscar producto…" className="pl-10" value={filters.search ?? ''} onChange={(e) => set('search', e.target.value)} />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Select aria-label="Categoría" value={filters.category ?? ''} onChange={(e) => set('category', e.target.value)}>
          <option value="">Categorías</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select aria-label="Ubicación" value={filters.location ?? ''} onChange={(e) => set('location', e.target.value)}>
          <option value="">Ubicaciones</option>
          {locations.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select aria-label="Estado" value={filters.status ?? ''} onChange={(e) => set('status', e.target.value as StockStatus | '')}>
          <option value="">Todos los estados</option>
          {(Object.keys(STATUS_LABELS) as StockStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </Select>
        <Select aria-label="Ordenar por" value={filters.sort} onChange={(e) => set('sort', e.target.value as SortKey)}>
          <option value="status">Ordenar: estado</option>
          <option value="name">Ordenar: nombre</option>
          <option value="quantity">Ordenar: cantidad</option>
        </Select>
      </div>

      {hiddenCount > 0 && (
        <button className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 underline" onClick={() => setShowHidden(!showHidden)}>
          {showHidden ? <EyeOff size={14} /> : <Eye size={14} />} {showHidden ? 'Ocultar de nuevo' : `Mostrar ${hiddenCount} ocultos`}
        </button>
      )}
      {visible.length === 0 ? (
        <EmptyState
          icon={<Package size={40} />}
          title={shown.length || hiddenCount ? 'Ningún producto coincide con los filtros' : 'Todavía no hay productos'}
          text={shown.length || hiddenCount ? undefined : 'Añade tu primer producto para empezar a controlar el stock.'}
          action={!shown.length && !hiddenCount && <Button onClick={() => setEditing('new')}>Añadir producto</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visible.map((p) => (
            <ProductRow
              key={p.id}
              product={p}
              warningDays={settings.expiryWarningDays}
              hidden={!isVisible(p, settings)}
              onAdjust={(d) => adjustProduct(p.id, d)}
              onQuick={() => setQuickId(p.id)}
              onEdit={() => setEditing(p)}
            />
          ))}
        </div>
      )}

      {editing && (
        <ProductForm
          product={editing === 'new' ? undefined : editing}
          onSave={saveProduct}
          onDelete={editing === 'new' ? undefined : () => deleteProduct(editing.id)}
          onClose={() => setEditing(null)}
        />
      )}
      {quick && (
        <QuickAdjustSheet product={quick} onAdjust={(d) => adjustProduct(quick.id, d)} onSet={(q) => setProductQuantity(quick.id, q)} onClose={() => setQuickId(null)} />
      )}
    </>
  );
}
