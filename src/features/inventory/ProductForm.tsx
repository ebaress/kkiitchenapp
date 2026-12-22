import { useState } from 'react';
import { Button, Field, Input, Select, Sheet, Textarea } from '../../components/ui';
import { useCategories, useLocations } from '../../hooks/useKitchen';
import { validateProduct } from '../../services/stockService';
import type { Product, Unit } from '../../types';
import { newId } from '../../utils/id';
import { UNITS, unitName } from '../../utils/units';

const DEFAULT_CATEGORIES = ['Lácteos', 'Verduras', 'Frutas', 'Carnes y pescados', 'Despensa', 'Bebidas', 'Congelados', 'Conservas'];
const DEFAULT_LOCATIONS = ['Nevera', 'Congelador', 'Despensa'];

const num = (v: string) => (v.trim() === '' ? NaN : Number(v.replace(',', '.')));

interface Props {
  product?: Product;
  onSave(p: Product): void;
  onDelete?(): void;
  onClose(): void;
}

export function ProductForm({ product, onSave, onDelete, onClose }: Props) {
  const categories = [...new Set([...useCategories(), ...DEFAULT_CATEGORIES])];
  const locations = [...new Set([...useLocations(), ...DEFAULT_LOCATIONS])];
  const [f, setF] = useState({
    name: product?.name ?? '',
    category: product?.category ?? '',
    quantity: String(product?.quantity ?? 0),
    unit: (product?.unit ?? 'ud') as Unit,
    min: String(product?.min ?? 1),
    max: String(product?.max ?? 5),
    location: product?.location ?? 'Despensa',
    expiryDate: product?.expiryDate ?? '',
    notes: product?.notes ?? '',
    hidden: product?.hidden ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate: Product = {
      id: product?.id ?? newId('prod'),
      name: f.name.trim(),
      category: f.category.trim(),
      quantity: num(f.quantity),
      unit: f.unit,
      min: num(f.min),
      max: num(f.max),
      location: f.location.trim(),
      expiryDate: f.expiryDate || undefined,
      notes: f.notes.trim() || undefined,
      base: product?.base,
      hidden: f.hidden || undefined,
    };
    const errs = validateProduct(candidate);
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      onSave(candidate);
      onClose();
    }
  };

  return (
    <Sheet title={product ? 'Editar producto' : 'Nuevo producto'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid grid-cols-2 gap-3">
        <Field label="Nombre" error={errors.name} className="col-span-2">
          {(a) => <Input {...a} value={f.name} onChange={set('name')} placeholder="Ej. Leche entera" />}
        </Field>
        <Field label="Categoría" error={errors.category}>
          {(a) => (
            <>
              <Input {...a} list="categories" value={f.category} onChange={set('category')} />
              <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </>
          )}
        </Field>
        <Field label="Ubicación" error={errors.location}>
          {(a) => (
            <>
              <Input {...a} list="locations" value={f.location} onChange={set('location')} />
              <datalist id="locations">{locations.map((c) => <option key={c} value={c} />)}</datalist>
            </>
          )}
        </Field>
        <Field label="Cantidad actual" error={errors.quantity}>
          {(a) => <Input {...a} inputMode="decimal" value={f.quantity} onChange={set('quantity')} />}
        </Field>
        <Field label="Unidad">
          {(a) => (
            <Select {...a} value={f.unit} onChange={set('unit')}>
              {UNITS.map((u) => <option key={u} value={u}>{unitName(u)} ({u})</option>)}
            </Select>
          )}
        </Field>
        <Field label="Stock mínimo" error={errors.min} hint="Por debajo se añade a la compra">
          {(a) => <Input {...a} inputMode="decimal" value={f.min} onChange={set('min')} />}
        </Field>
        <Field label="Stock máximo" error={errors.max} hint="Objetivo al reponer">
          {(a) => <Input {...a} inputMode="decimal" value={f.max} onChange={set('max')} />}
        </Field>
        <Field label="Caducidad (opcional)" className="col-span-2">
          {(a) => <Input {...a} type="date" value={f.expiryDate} onChange={set('expiryDate')} />}
        </Field>
        <Field label="Notas (opcional)" className="col-span-2">
          {(a) => <Textarea {...a} rows={2} value={f.notes} onChange={set('notes')} />}
        </Field>
        <label className="col-span-2 flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={f.hidden} onChange={(e) => setF({ ...f, hidden: e.target.checked })} />
          Ocultar este producto
        </label>
        <div className="col-span-2 mt-2 flex gap-2">
          {onDelete && (
            <Button
              variant="danger"
              onClick={() => {
                if (window.confirm(`¿Eliminar "${product?.name}"?`)) {
                  onDelete();
                  onClose();
                }
              }}
            >
              Eliminar
            </Button>
          )}
          <Button type="submit" className="flex-1">Guardar</Button>
        </div>
      </form>
    </Sheet>
  );
}
