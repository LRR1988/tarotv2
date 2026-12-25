import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { loadEditedContent } from './editorial-content.mjs';
const snapshot = await loadEditedContent();
await writeFile('src/data/deckSnapshot.json', JSON.stringify({ decks: snapshot.decks, cards: snapshot.cards }));
await writeFile('src/data/blogSnapshot.json', JSON.stringify({ posts: snapshot.posts }));
const slug = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-');
const index = {};
for (const card of snapshot.cards) {
  const path = card.deck_id === 'tarot_master' ? `/spread/archive/${card.id}` : `/archive/${card.id}`;
  if (index[path]) throw new Error(`Duplicate card route: ${path}`);
  index[path] = { title: `${card.name}: significado y reflexión`, description: card.interpretation_present.slice(0, 155), image: card.image };
  if (card.deck_id !== 'tarot_master') {
    const alias = `/archive/${slug(card.name)}`;
    if (!index[alias]) index[alias] = { ...index[path], canonicalPath: path };
  }
}
for (const [oldId, newId] of Object.entries(snapshot.aliases)) {
  const canonicalPath = `/archive/${newId}`;
  index[`/archive/${oldId}`] = { ...index[canonicalPath], canonicalPath };
}
for (const post of snapshot.posts) index[`/blog/${post.slug}`] = { title: post.title, description: post.excerpt, image: post.image_url, published: post.published_at, modified: post.reviewed_at };
const guides = JSON.parse(await readFile('content/guides.json', 'utf8'));
for (const guide of guides) index[`/guide/${guide.slug}`] = { title: guide.title, description: guide.description };
await writeFile('src/data/pageIndex.json', JSON.stringify(index, null, 2));
await mkdir('public/api', { recursive: true });
await writeFile('public/api/cards.json', JSON.stringify(snapshot.cards.map(({ id, name, interpretation_present }) => ({ id, name, interpretation_present }))));
console.log(`Prepared ${Object.keys(index).length} content routes.`);
