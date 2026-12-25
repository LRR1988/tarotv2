import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { Writable } from 'node:stream';
import { AppShell } from './App';
import { fetchOracleDecks } from './data/oracles';
import { sitePages } from './data/sitePages';
import pageIndex from './data/pageIndex.json';
import type { PageMetadata } from './components/Seo';

export const metadata: Record<string, PageMetadata> = { ...sitePages, ...pageIndex };
export async function render(path: string): Promise<string> {
  const decks = await fetchOracleDecks();
  return new Promise((resolve, reject) => {
    let html = '';
    let failed = false;
    const destination = new Writable({ write(chunk, _encoding, done) { html += chunk.toString(); done(); } });
    const timer = setTimeout(() => { stream.abort(); reject(new Error(`SSR timed out: ${path}`)); }, 10000);
    destination.on('finish', () => { clearTimeout(timer); if (!failed) resolve(html); });
    const stream = renderToPipeableStream(<StaticRouter location={path}><AppShell language="es" setLanguage={() => undefined} initialDecks={decks} /></StaticRouter>, {
      onAllReady() { stream.pipe(destination); },
      onError(error) { failed = true; clearTimeout(timer); reject(error); },
    });
  });
}
