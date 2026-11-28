import fs from 'node:fs';
import path from 'node:path';
import type { FileMap } from '../../src/storage/folder';

export const FIXTURES = path.resolve(__dirname, '../fixtures');

const TYPES: Record<string, string> = { json: 'application/json', jpg: 'image/jpeg', png: 'image/png' };

/** Liest einen Fixture-Ordner rekursiv in eine Dateiliste (wie readDirectory im Browser). */
export function leseOrdner(name: string, mitTyp = true): FileMap {
  const root = path.join(FIXTURES, name);
  const files: FileMap = new Map();
  const walk = (dir: string, prefix: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix + e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), rel + '/');
      else {
        const ext = e.name.split('.').pop()!.toLowerCase();
        files.set(rel, new Blob([fs.readFileSync(path.join(dir, e.name))], mitTyp ? { type: TYPES[ext] ?? '' } : {}));
      }
    }
  };
  walk(root, '');
  return files;
}

export function leseJson(name: string): any {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8'));
}

export function leseText(rel: string): string {
  return fs.readFileSync(path.join(FIXTURES, rel), 'utf8');
}

/** Kleines Test-JPEG (1 × 1 Pixel) als Bytes. */
export const MINI_JPEG = Uint8Array.from(
  atob('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='),
  (c) => c.charCodeAt(0),
);
