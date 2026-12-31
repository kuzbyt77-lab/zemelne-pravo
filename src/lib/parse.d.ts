import type { Block, Section } from './laws';
export function slug(nreg: string): string;
export function blocksOf(html: string): Block[];
export function sectionsOf(blocks: Block[]): Section[];
