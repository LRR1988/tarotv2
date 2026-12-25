import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { editorialFields, mergeCardMetadata } from './editorial-content.mjs';

// Retired the automatic remote writer. New copy starts as a local draft.
const id = process.argv[2];
if (!id) {
  console.log('Uso: node scripts/populate_descriptions.js <id-de-carta>');
  console.log('Crea una plantilla local sin publicar. Consulta content/README.md.');
  process.exit(0);
}
const snapshot = JSON.parse(await readFile('src/data/contentSnapshot.json', 'utf8'));
const localCards = JSON.parse(await readFile('content/localCards.json', 'utf8'));
const card = mergeCardMetadata(snapshot.cards, localCards).find(item => item.id === id);
if (!card) throw new Error('La carta no existe en el catálogo local.');
const draft = { id: card.id, ...Object.fromEntries(editorialFields.map(field => [field, ''])) };
await mkdir('.private/editorial-drafts', { recursive: true });
const filename = `.private/editorial-drafts/${id.replace(/[^a-zA-Z0-9_-]/g, '_')}-${Date.now()}.json`;
await writeFile(filename, JSON.stringify(draft, null, 2) + '\n', { flag: 'wx' });
console.log(`Plantilla de ${card.name}: ${filename}. Completa los nueve campos y revisa sus diferencias con cartas cercanas antes de incorporarla a content/cards/.`);
