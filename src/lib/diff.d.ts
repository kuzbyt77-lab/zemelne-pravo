import type { Block, Change, Part, Section } from './laws';
export type Cell = string | Part[];
export type Item = { b?: Block; parts?: Part[]; rows?: { cells?: Cell[]; gone?: string }[]; gone?: string };
export function overlay(section: Section, change: Change): { title?: Part[]; items: Item[]; rest: string[] };
