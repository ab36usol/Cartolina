// Startet Vitest (npm test). Unter Windows lädt sich Vitest 0.34 doppelt, wenn der Laufwerksbuchstabe
// des Arbeitsordners kleingeschrieben ist („c:\…“, z. B. im VS-Code-Terminal) – dann schlagen alle Tests
// mit „Cannot read properties of undefined (reading 'test')“ fehl. Deshalb hier vorher vereinheitlichen.
const cwd = process.cwd();
if (/^[a-z]:/.test(cwd)) process.chdir(cwd[0].toUpperCase() + cwd.slice(1));
await import('vitest/vitest.mjs');
