export const PROJECT_IDS = [
  'sanriogang',
  'menubox',
  'refined-windows',
  'rtls',
  'skinfolio',
] as const;

export type ProjectId = (typeof PROJECT_IDS)[number];
