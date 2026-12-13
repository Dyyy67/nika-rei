import type { Person } from './config';
export type { Person };
export interface Base { id: string; author: Person; createdAt: Date | null; updatedAt: Date | null; rev: number }
export type Kind = 'letter' | 'note';
export interface Writing extends Base {
  kind: Kind; title: string; body: string; paper: string; font: string; color: string; status: 'draft' | 'published';
}
export interface Track extends Base {
  title: string; artist: string; message: string; chunkCount: number; contentType: string; size: number;
}
export interface Memory extends Base {
  title: string; description: string; date: string; photoV: number;
}
export interface Activity { id: string; who: Person; text: string; createdAt: Date | null }
