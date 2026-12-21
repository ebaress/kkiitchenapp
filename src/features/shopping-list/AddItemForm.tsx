import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button, Input, Select } from '../../components/ui';
import { useAppStore } from '../../store/useAppStore';
import type { Requirement, Unit } from '../../types';
import { UNITS } from '../../utils/units';

/** Alta manual: si el nombre coincide con un producto del inventario, se vincula a él. */
export function AddItemForm({ onAdd }: { onAdd(r: Requirement): void }) {
  const products = useAppStore((s) => s.products);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState<Unit>('ud');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = Number(qty.replace(',', '.'));
    if (!name.trim()) return setError('Escribe el nombre del producto');
    if (!(q > 0)) return setError('La cantidad debe ser mayor que 0');
    const match = products.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    onAdd({ productId: match?.id, name: match?.name ?? name.trim(), category: match?.category, quantity: q, unit: match?.unit ?? unit });
    setName('');
    setQty('1');
    setError('');
  };

  return (
    <form onSubmit={submit} className="mb-4 flex flex-wrap gap-2" noValidate>
      <Input aria-label="Producto" list="shop-products" placeholder="Añadir producto…" value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 basis-40" />
      <datalist id="shop-products">{products.map((p) => <option key={p.id} value={p.name} />)}</datalist>
      <Input aria-label="Cantidad" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} className="w-20" />
      <Select aria-label="Unidad" value={unit} onChange={(e) => setUnit(e.target.value as Unit)} className="w-24">
        {UNITS.map((u) => <option key={u}>{u}</option>)}
      </Select>
      <Button type="submit" size="icon" aria-label="Añadir a la lista"><Plus size={20} /></Button>
      {error && <p role="alert" className="w-full text-xs text-red-600">{error}</p>}
    </form>
  );
}
