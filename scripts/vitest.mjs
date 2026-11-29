// Startet Vitest (npm test). Unter Windows lädt sich Vitest doppelt, wenn der Laufwerksbuchstabe des
// Arbeitsordners kleingeschrieben ist („c:\…“, z. B. im VS-Code-Terminal) – dann schlagen alle Tests mit
// „Vitest failed to find the runner“ fehl (betrifft Vitest 0.34 bis mindestens 5.1). Deshalb hier vorher
// vereinheitlichen und Vitest über den Dateipfad laden (der Paketpfad „vitest/vitest.mjs“ ist nicht freigegeben).
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const cwd = process.cwd();
if (/^[a-z]:/.test(cwd)) process.chdir(cwd[0].toUpperCase() + cwd.slice(1));
await import(pathToFileURL(path.resolve('node_modules/vitest/vitest.mjs')).href);
