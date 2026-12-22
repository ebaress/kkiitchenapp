import type { Settings } from '../types';

interface Visible { base?: boolean; hidden?: boolean }

/** Un elemento se muestra si no está oculto y (no es dato base o los datos base están activados). */
export const isVisible = (item: Visible, settings: Pick<Settings, 'showBaseData'>): boolean =>
  !item.hidden && (settings.showBaseData || !item.base);

export const visibleOnly = <T extends Visible>(items: T[], settings: Pick<Settings, 'showBaseData'>): T[] =>
  items.filter((i) => isVisible(i, settings));
