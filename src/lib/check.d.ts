import type { LawMeta, Section } from './laws';
export function checkAct(
  meta: LawMeta, oldBody: () => Section[], get: (url: string) => Promise<string>,
): Promise<{ meta: LawMeta; body?: Section[]; basis?: string[] } | null>;
export function sortable(date: string): string;
