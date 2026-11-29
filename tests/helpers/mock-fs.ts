/**
 * Nachbau der File System Access API (nur die Teile, die src/storage/folder.ts benutzt):
 * Ordner als verschachtelte Maps im Speicher. Damit lassen sich writeDirectory/readDirectory ohne Browser testen.
 */
export class MockFile {
  kind = 'file' as const;
  constructor(public name: string, public blob: Blob) {}
  async getFile(): Promise<File> {
    return new File([this.blob], this.name, { type: this.blob.type });
  }
  async createWritable() {
    const parts: Blob[] = [];
    return {
      write: async (b: Blob) => void parts.push(b),
      close: async () => {
        this.blob = new Blob(parts, { type: parts[0]?.type ?? '' });
        this.writes++;
      },
    };
  }
  writes = 0;
}

export class MockDir {
  kind = 'directory' as const;
  entries = new Map<string, MockDir | MockFile>();
  constructor(public name: string) {}

  async getFileHandle(name: string, opts: { create?: boolean } = {}): Promise<MockFile> {
    const e = this.entries.get(name);
    if (e instanceof MockFile) return e;
    if (e) throw new DOMException('Ist ein Ordner', 'TypeMismatchError');
    if (!opts.create) throw new DOMException('Nicht gefunden', 'NotFoundError');
    const f = new MockFile(name, new Blob([]));
    this.entries.set(name, f);
    return f;
  }

  async getDirectoryHandle(name: string, opts: { create?: boolean } = {}): Promise<MockDir> {
    const e = this.entries.get(name);
    if (e instanceof MockDir) return e;
    if (e) throw new DOMException('Ist eine Datei', 'TypeMismatchError');
    if (!opts.create) throw new DOMException('Nicht gefunden', 'NotFoundError');
    const d = new MockDir(name);
    this.entries.set(name, d);
    return d;
  }

  async removeEntry(name: string): Promise<void> {
    const e = this.entries.get(name);
    if (!e) throw new DOMException('Nicht gefunden', 'NotFoundError');
    if (e instanceof MockDir && e.entries.size) throw new DOMException('Nicht leer', 'InvalidModificationError');
    this.entries.delete(name);
  }

  async *values(): AsyncGenerator<MockDir | MockFile> {
    for (const e of this.entries.values()) yield e;
  }

  queryPermission = async () => 'granted';
  requestPermission = async () => 'granted';

  /** Alle Dateipfade (sortiert), z. B. für Vergleiche im Test. */
  paths(prefix = ''): string[] {
    const out: string[] = [];
    for (const [n, e] of this.entries) {
      if (e instanceof MockDir) out.push(...e.paths(prefix + n + '/'));
      else out.push(prefix + n);
    }
    return out.sort();
  }

  /** Datei anlegen (mit Zwischenordnern). */
  put(path: string, blob: Blob): MockFile {
    const parts = path.split('/');
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- Startpunkt für den Weg durch die Unterordner
    let d: MockDir = this;
    for (const p of parts.slice(0, -1)) {
      let n = d.entries.get(p);
      if (!(n instanceof MockDir)) d.entries.set(p, (n = new MockDir(p)));
      d = n;
    }
    const f = new MockFile(parts[parts.length - 1], blob);
    d.entries.set(f.name, f);
    return f;
  }

  file(path: string): MockFile | undefined {
    const parts = path.split('/');
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- Startpunkt für den Weg durch die Unterordner
    let d: MockDir | MockFile | undefined = this;
    for (const p of parts) d = d instanceof MockDir ? d.entries.get(p) : undefined;
    return d instanceof MockFile ? d : undefined;
  }
}
