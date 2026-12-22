import type { ShoppingList } from '../types';
import { formatQuantity } from '../utils/units';
import { groupByCategory } from './shoppingService';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Lista en texto plano con casillas, apta para WhatsApp, notas o mensajes. */
export function listToText(list: ShoppingList): string {
  const lines = [`🛒 ${list.name}`];
  for (const [category, items] of groupByCategory(list.items)) {
    lines.push('', category.toUpperCase());
    for (const i of items) lines.push(`${i.checked ? '☑' : '☐'} ${i.name} – ${formatQuantity(i.quantity, i.unit)}${i.urgent ? ' (urgente)' : ''}`);
  }
  return lines.join('\n');
}

/**
 * Página HTML autónoma (sin conexión ni dependencias) en la que quien la abra
 * puede tachar productos; el estado se guarda en su propio navegador.
 */
export function listToHtml(list: ShoppingList): string {
  const key = `kitchenstock.shared.${list.id}`;
  const sections = groupByCategory(list.items)
    .map(
      ([category, items]) =>
        `<h2>${escapeHtml(category)}</h2><ul>${items
          .map(
            (i, n) =>
              `<li><label><input type="checkbox" data-k="${escapeHtml(i.id || String(n))}"><span>${escapeHtml(i.name)}</span><b>${escapeHtml(formatQuantity(i.quantity, i.unit))}</b></label></li>`,
          )
          .join('')}</ul>`,
    )
    .join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(list.name)}</title>
<style>body{font:16px system-ui,sans-serif;max-width:560px;margin:0 auto;padding:16px;background:#f8fafc;color:#0f172a}h1{font-size:1.4rem}h2{font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;color:#64748b;margin:20px 0 6px}ul{list-style:none;margin:0;padding:0;background:#fff;border-radius:16px;border:1px solid #e2e8f0}li+li{border-top:1px solid #f1f5f9}label{display:flex;align-items:center;gap:12px;padding:14px}input{width:24px;height:24px;accent-color:#059669}span{flex:1}b{font-weight:500;color:#64748b}input:checked~span{text-decoration:line-through;color:#94a3b8}input:checked~b{opacity:.5}#c{color:#64748b;font-size:.85rem}</style></head>
<body><h1>🛒 ${escapeHtml(list.name)}</h1><p id="c"></p>${sections}
<script>var K=${JSON.stringify(key)},s={};try{s=JSON.parse(localStorage.getItem(K)||"{}")}catch(e){}
var b=[].slice.call(document.querySelectorAll("input"));function u(){document.getElementById("c").textContent=b.filter(function(x){return x.checked}).length+" de "+b.length+" tachados"}
b.forEach(function(x){x.checked=!!s[x.dataset.k];x.onchange=function(){s[x.dataset.k]=x.checked;localStorage.setItem(K,JSON.stringify(s));u()}});u()</script></body></html>`;
}
