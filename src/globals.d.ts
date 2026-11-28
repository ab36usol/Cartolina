/** Globale Typ-Ergänzungen für window. */
import type { App } from './ui/app';
import type { DirHandle } from './storage/folder';

/** Erweiterungen von window, die TypeScript 5.4 noch nicht kennt bzw. die die App selbst setzt. */
declare global {
  /** Version aus package.json (von Vite eingesetzt) */
  const __CARTOLINA_VERSION__: string;
  /** Build-Datum (JJJJ-MM-TT) bzw. „Entwicklung“ im Dev-Server */
  const __CARTOLINA_BUILD__: string;
  interface Window {
    /** Gesetzt, sobald Schriften geladen sind und die App bzw. Test-Ansicht steht (für automatische Tests). */
    __ready?: boolean;
    /** Die App-Instanz – Schnittstelle für automatische Tests und Beispiel-Exporte. */
    __cartolina?: App;
    /** File System Access API (Chrome, Edge): Ordner wählen. Fehlt in anderen Browsern. */
    showDirectoryPicker?(options?: { id?: string; mode?: 'read' | 'readwrite' }): Promise<DirHandle>;
  }
}

export {};
