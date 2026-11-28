import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { version: string };

/**
 * Datenschutz: index.html enthält eine Content-Security-Policy mit connect-src 'none'.
 *  - Im Build (eine einzige HTML-Datei) bleibt sie streng: kein Netzwerk, keine externen Quellen.
 *    Das Inline-Skript wird zusätzlich per SHA-256-Hash freigegeben (kein 'unsafe-inline').
 *  - Nur im lokalen Dev-Server (npm run dev) braucht Vite eine Verbindung zu sich selbst
 *    (localhost) für das automatische Neuladen. Das ist kein Internetzugriff.
 */
function cspPlugin(): Plugin {
  let isServe = false;
  return {
    name: 'cartolina-csp',
    configResolved(c) {
      isServe = c.command === 'serve';
    },
    transformIndexHtml(html) {
      if (!isServe) return html;
      return html.replace(
        /(content="[^"]*)connect-src 'none'/,
        "$1connect-src 'self' ws://localhost:5173 ws://127.0.0.1:5173",
      );
    },
  };
}

function finalizeSingleFile(): Plugin {
  return {
    name: 'cartolina-finalize',
    apply: 'build',
    enforce: 'post',
    closeBundle() {
      const dist = path.resolve('dist');
      const src = path.join(dist, 'index.html');
      if (!fs.existsSync(src)) return;
      let html = fs.readFileSync(src, 'utf8');
      // Hashes aller Inline-Skripte berechnen und 'unsafe-inline' für Skripte ersetzen
      const hashes: string[] = [];
      html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (m, body: string) => {
        if (body.trim()) hashes.push(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
        return m;
      });
      html = html.replace(/script-src 'self' 'unsafe-inline'/, `script-src ${hashes.join(' ')}`);
      fs.writeFileSync(path.join(dist, 'Cartolina.html'), html);
      fs.unlinkSync(src);
    },
  };
}

export default defineConfig(({ command }) => ({
  base: './',
  // Version und Build-Datum für die Anzeige in der App (im Dev-Server: „Entwicklung“)
  define: {
    __CARTOLINA_VERSION__: JSON.stringify(pkg.version),
    __CARTOLINA_BUILD__: JSON.stringify(command === 'build' ? new Date().toISOString().slice(0, 10) : 'Entwicklung'),
  },
  plugins: [cspPlugin(), viteSingleFile(), finalizeSingleFile()],
  server: { port: 5173, strictPort: true, host: '127.0.0.1' },
  preview: { port: 5174, host: '127.0.0.1' },
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 100_000,
  },
}));
