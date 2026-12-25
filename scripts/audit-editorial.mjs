import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { loadEditedContent, normalizeText, editorialFields } from './editorial-content.mjs';

const { cards, entries, aliases, posts, scheduledPosts } = await loadEditedContent();
const raw = JSON.parse(await readFile('src/data/contentSnapshot.json', 'utf8'));
const counts = Object.fromEntries(['nature', 'monsters', 'emotions', 'trades', 'tarot_master'].map(deck => [deck, cards.filter(card => card.deck_id === deck).length]));
assert.deepEqual(counts, { nature: 30, monsters: 30, emotions: 30, trades: 30, tarot_master: 78 });
const words = text => text.trim().split(/\s+/).length;
const duplicates = values => {
  const groups = new Map();
  for (const { id, text } of values) {
    const key = normalizeText(text);
    groups.set(key, [...(groups.get(key) ?? []), id]);
  }
  return [...groups.values()].filter(group => group.length > 1);
};
for (const field of ['present', 'past', 'future', 'practice', 'nuance']) {
  assert.deepEqual(duplicates(entries.map(entry => ({ id: entry.id, text: entry[field] }))), [], `Repeated ${field}`);
}
const repeatedQuestions = duplicates(entries.flatMap(entry => ['questionPast', 'questionPresent', 'questionFuture'].map(field => ({ id: `${entry.id}.${field}`, text: entry[field] }))));
assert.deepEqual(repeatedQuestions, [], 'Repeated questions, including across perspectives');
for (const entry of entries) {
  for (const field of ['past', 'present', 'future']) {
    assert.ok(words(entry[field]) >= 10 && words(entry[field]) <= 120, `${entry.id}.${field}: check interpretation length`);
  }
  assert.equal(new Set([entry.past, entry.present, entry.future].map(normalizeText)).size, 3, `Same interpretation across perspectives: ${entry.id}`);
  for (const field of ['questionPast', 'questionPresent', 'questionFuture']) assert.ok(entry[field].startsWith('¿') && entry[field].endsWith('?'), `Missing question punctuation: ${entry.id}.${field}`);
  for (const field of editorialFields) assert.ok(!/arquitecto del control absoluto|fenomenolog[ií]a|tratado de sabidur[ií]a/i.test(entry[field]), `Legacy boilerplate: ${entry.id}.${field}`);
}
const tarot = cards.filter(card => card.deck_id === 'tarot_master');
assert.equal(tarot.filter(card => card.card_type === 'major').length, 22);
for (const suit of ['bastos', 'copas', 'espadas', 'oros']) {
  const suited = tarot.filter(card => card.suit === suit);
  assert.deepEqual(suited.filter(card => card.card_type === 'minor').map(card => card.number).sort((a, b) => a - b), [1,2,3,4,5,6,7,8,9,10]);
  assert.deepEqual(suited.filter(card => card.card_type === 'court').map(card => card.rank).sort(), ['caballero', 'paje', 'reina', 'rey']);
}
const artwork = new Map();
for (const card of cards) {
  const url = new URL(card.image);
  assert.ok(url.hostname === 'oraculoluzrey.com' && url.pathname.startsWith('/assets/cards/'), `Nonlocal artwork: ${card.id}`);
  const bytes = await readFile(`public${url.pathname}`);
  assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', `Invalid WebP: ${card.id}`);
  assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', `Invalid WebP: ${card.id}`);
  const hash = createHash('sha256').update(bytes).digest('hex');
  assert.ok(!artwork.has(hash), `Repeated illustration: ${card.id} and ${artwork.get(hash)}`);
  artwork.set(hash, card.id);
}
// Similar wording is a review cue, not a test of semantic or literary quality.
const allPosts = [...posts.filter(post => !scheduledPosts.some(item => item.id === post.id)), ...scheduledPosts];
assert.equal(raw.posts.length, 19, 'Review the imported editorial coverage before changing the article count');
assert.equal(allPosts.length, raw.posts.length + scheduledPosts.length, 'Scheduled coverage mismatch');
assert.equal(new Set(allPosts.map(post => normalizeText(post.title))).size, allPosts.length, 'Repeated article title');
assert.equal(new Set(allPosts.map(post => normalizeText(post.content))).size, allPosts.length, 'Repeated article body');
for (const post of allPosts) {
  const original = raw.posts.find(item => item.id === post.id);
  if (original) {
    assert.equal(post.slug, original.slug, 'Keep existing article URLs');
    assert.equal(post.published_at, original.published_at, 'Keep the original publication date');
  }
  assert.ok(Number.isFinite(Date.parse(post.reviewed_at)), 'Missing article review date');
  assert.ok(!/Visual Prompt:|\bTags:|\bLorem ipsum\b|[\uFFFD]/i.test(post.content), `Unprocessed article: ${post.id}`);
  assert.ok(post.content.split(/\n\n/).length > 3, `Article needs readable paragraphs: ${post.id}`);
  assert.ok(cards.some(card => card.id === post.card_id && card.image === post.image_url), `Article artwork must match its card: ${post.id}`);
}
const stop = new Set('para como esta este estas estos puede puedes hacer algo sobre entre desde porque cuando antes despues forma parte mismo misma cada tiene tienen solo tambien una unas uno unos con que del las los por sin sus mas una'.split(' '));
const tokens = text => new Set(normalizeText(text).split(' ').filter(word => word.length > 3 && !stop.has(word)));
const terms = entries.map(entry => tokens(entry.present));
const similar = [];
for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
  const overlap = [...terms[i]].filter(word => terms[j].has(word)).length;
  const score = overlap / new Set([...terms[i], ...terms[j]]).size;
  if (score > .15) similar.push({ cards: [entries[i].id, entries[j].id], overlap: Number(score.toFixed(3)) });
}
const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const medians = {};
for (const lens of ['past', 'present', 'future']) {
  const field = `interpretation_${lens}`;
  medians[lens] = { before: median(raw.cards.filter(card => cards.some(item => item.id === card.id)).map(card => words(card[field] ?? ''))), after: median(cards.map(card => words(card[field]))) };
}
const report = { date: new Date().toISOString(), cards: cards.length, reviewedArticles: allPosts.length, publishedArticles: posts.length, scheduledArticles: scheduledPosts.length, questions: entries.length * 3, practices: entries.length, uniqueIllustrations: artwork.size, counts, aliases, repeatedQuestions, interpretationWordMedians: medians, wordingToReview: similar.sort((a, b) => b.overlap - a.overlap).slice(0, 15) };
await mkdir('.private', { recursive: true });
await writeFile('.private/editorial-audit.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
