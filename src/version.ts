/** Version der App (aus package.json) und Build-Datum – angezeigt im Startdialog und im Projektmenü. */
export const APP_VERSION: string = typeof __CARTOLINA_VERSION__ === 'string' ? __CARTOLINA_VERSION__ : '?';
export const APP_BUILD: string = typeof __CARTOLINA_BUILD__ === 'string' ? __CARTOLINA_BUILD__ : '?';

/** z. B. „Version 1.1.0 · Build 2026-11-28“ */
export function versionLabel(): string {
  return `Version ${APP_VERSION} · ${APP_BUILD === 'Entwicklung' ? 'Entwicklung' : 'Build ' + APP_BUILD}`;
}
