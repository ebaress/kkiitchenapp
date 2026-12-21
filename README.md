# KitchenStock

Gestor de stock de cocina y planificador de comidas. PWA (React + TypeScript + Vite + Tailwind) que funciona **100 % offline**: todos los datos se guardan en el dispositivo (IndexedDB). Sin backend, sin cuentas, sin costes.

## Funcionalidades
- **Mi stock**: CRUD de productos, +/− rápido, compra/consumo/cantidad exacta, mínimos y máximos, búsqueda, filtros (categoría, ubicación, estado) y orden.
- **Lista de la compra**: generada desde el stock (hasta el máximo; agotados prioritarios; excedidos nunca), productos manuales, cantidades editables, agrupada por categoría, comprados → suman al stock, historial de listas.
- **Recetas**: CRUD, escalado por comensales, disponibilidad con conversión de unidades (kg/g, l/ml), faltantes y "cocinar" (descuenta stock).
- **¿Qué puedo cocinar?**: ranking determinista (cocinables → faltan pocos ingredientes) que favorece productos próximos a caducar o con poco stock; filtros y "añadir lo que falta a la compra".
- **Menús**: planificador semanal (comida/cena), recomendaciones por stock, ingredientes consolidados sin duplicar y lista de la compra conjunta.
- **Inicio**: métricas y accesos rápidos. **Configuración**: días de aviso de caducidad, exportar JSON, restaurar demo.

## Comandos
```bash
npm install
npm run dev        # desarrollo
npm test           # tests unitarios (Vitest)
npm run typecheck  # TypeScript estricto
npm run build      # typecheck + build de producción en dist/ (incluye service worker)
npm run preview    # sirve dist/ para probar la PWA
npm run icons      # regenera los iconos PNG desde public/icons/icon.svg
```

## Arquitectura
```
src/
  data/       JSON iniciales (inventario, recetas, ajustes) – solo lectura
  db/         KitchenRepository (interfaz) + IndexedDbRepository + seed
  services/   Lógica de negocio pura (stock, compras, recetas, menús) + tests
  store/      Zustand: estado en memoria + escritura en el repositorio
  features/   Componentes por dominio (inventory, shopping-list, recipes, meal-planner)
  pages/      Pantallas;  components/ → UI reutilizable y layout;  hooks/, utils/, types/
```
- **Datos iniciales vs. del usuario**: los JSON de `src/data` solo se usan para sembrar IndexedDB la primera vez (o al "Restaurar demo"); a partir de ahí manda IndexedDB.
- **Migrar a API REST**: implementar `KitchenRepository` (`src/db/repository.ts`) contra el backend y cambiar la instancia en `src/store/useAppStore.ts`. Los servicios no dependen de la persistencia.
- Enrutado con `HashRouter` para que funcione en cualquier hosting estático.

## Despliegue gratuito
Es un sitio estático (`dist/`):
- **GitHub Pages** (repositorios públicos gratis): `BASE_PATH=/nombre-repo/ npm run build` y publicar `dist/` (p. ej. con la acción oficial `actions/deploy-pages`).
- **Cloudflare Pages** / **Netlify** / **Vercel** (planes gratuitos, sin tarjeta): comando `npm run build`, directorio `dist`.
- Para instalarla como PWA hace falta servirla por HTTPS (todos los anteriores lo hacen) o `localhost`.
