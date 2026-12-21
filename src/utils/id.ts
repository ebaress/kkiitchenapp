export const newId = (prefix = 'id'): string =>
  `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
