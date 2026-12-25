import { readFile } from 'node:fs/promises';
import { loadScheduledPosts, selectPublishedPosts } from './scheduled-content.mjs';

export const editorialDecks = ['nature', 'emotions', 'trades', 'monsters', 'tarot_master'];
export const hiddenCardIds = new Set(['nature-2', 'nature-amanecer', 'monsters-lamassu']);
export const editorialFields = ['focus', 'present', 'past', 'future', 'questionPast', 'questionPresent', 'questionFuture', 'practice', 'nuance'];
export const normalizeText = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Keep locally authored cards when refreshing the original remote snapshot.
// A later remote import of the same ID needs an explicit reconciliation.
export function mergeCardMetadata(importedCards, localCards) {
  const ids = new Set(importedCards.map(card => card.id));
  for (const card of localCards) {
    for (const field of ['id', 'name', 'deck_id', 'type', 'image']) {
      if (typeof card[field] !== 'string' || !card[field].trim()) throw new Error(`Missing local metadata ${field}: ${card.id}`);
    }
    if (ids.has(card.id)) throw new Error(`Local card ID already exists: ${card.id}. Reconcile content/localCards.json with the imported snapshot.`);
    ids.add(card.id);
  }
  return [...importedCards, ...localCards];
}

export async function loadEditedContent({ asOf = process.env.EDITORIAL_AS_OF ?? new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') } = {}) {
  const [snapshot, aliases, imageOverrides, localCards, articles, caseStudies, ...decks] = await Promise.all([
    readFile('src/data/contentSnapshot.json', 'utf8').then(JSON.parse),
    readFile('src/data/cardAliases.json', 'utf8').then(JSON.parse),
    readFile('content/cardImages.json', 'utf8').then(JSON.parse),
    readFile('content/localCards.json', 'utf8').then(JSON.parse),
    readFile('content/articles.json', 'utf8').then(JSON.parse),
    readFile('content/articleCaseStudies.json', 'utf8').then(JSON.parse),
    ...editorialDecks.map(deck => readFile(`content/cards/${deck}.json`, 'utf8').then(JSON.parse)),
  ]);
  const active = new Set(snapshot.decks.filter(deck => deck.is_active).map(deck => deck.id));
  for (const card of localCards) {
    if (!active.has(card.deck_id) || hiddenCardIds.has(card.id) || aliases[card.id]) throw new Error(`Local card must belong to the visible catalog: ${card.id}`);
  }
  const visible = mergeCardMetadata(snapshot.cards, localCards).filter(card => active.has(card.deck_id) && !hiddenCardIds.has(card.id) && !aliases[card.id]);
  const entries = decks.flat();
  const edits = new Map(entries.map(entry => [entry.id, entry]));
  if (edits.size !== entries.length) throw new Error('Repeated editorial card identifier');
  if (edits.size !== visible.length || visible.some(card => !edits.has(card.id))) throw new Error('Every visible card must have a reviewed editorial record; review new imported cards before building.');
  const names = new Set();
  for (const card of visible) {
    const key = `${card.deck_id}:${normalizeText(card.name)}`;
    if (names.has(key)) throw new Error(`Duplicate name in the same deck: ${card.name}`);
    names.add(key);
    const edit = edits.get(card.id);
    for (const field of editorialFields) {
      if (typeof edit[field] !== 'string' || !edit[field].trim()) throw new Error(`Missing ${field}: ${card.id}`);
      if (/\\n|\*\*|^##|[\uFFFD]/.test(edit[field])) throw new Error(`Unprocessed formatting in ${card.id}.${field}`);
    }
  }
  for (const [oldId, newId] of Object.entries(aliases)) {
    if (!snapshot.cards.some(card => card.id === oldId) || !edits.has(newId) || aliases[newId]) throw new Error(`Invalid card alias: ${oldId}`);
  }
  for (const [id, image] of Object.entries(imageOverrides)) {
    if (!edits.has(id) || !image.startsWith('https://oraculoluzrey.com/assets/cards/')) throw new Error(`Invalid reviewed image: ${id}`);
  }
  const cards = visible.map(card => {
    const edit = edits.get(card.id);
    // Ship only the reviewed copy, not the discarded legacy rituals and slogans.
    return {
      id: card.id, name: card.name, type: card.type, image: imageOverrides[card.id] ?? card.image, deck_id: card.deck_id,
      card_type: card.card_type ?? null, rank: card.rank ?? null, suit: card.suit ?? null, number: card.number ?? null,
      focus: edit.focus,
      interpretation_past: edit.past, interpretation_present: edit.present, interpretation_future: edit.future,
      question_past: edit.questionPast, question_present: edit.questionPresent, question_future: edit.questionFuture,
      challenge_present: edit.practice, daily_description: edit.nuance,
    };
  });
  const reviewedPosts = new Map(articles.map(article => [article.id, article]));
  for (const [cardId, text] of Object.entries(caseStudies)) {
    if (!articles.some(article => article.card_id === cardId) || typeof text !== 'string' || !text.trim()) throw new Error(`Invalid article case study: ${cardId}`);
  }
  if (reviewedPosts.size !== articles.length || reviewedPosts.size !== snapshot.posts.length || snapshot.posts.some(post => !reviewedPosts.has(post.id))) throw new Error('Every published article needs one reviewed record in content/articles.json.');
  const posts = snapshot.posts.map(post => {
    const article = reviewedPosts.get(post.id);
    const cardId = aliases[post.card_id] ?? post.card_id;
    const card = cards.find(card => card.id === cardId);
    if (!card || article.card_id !== cardId || ['title', 'excerpt', 'content', 'reviewed_at'].some(field => typeof article[field] !== 'string' || !article[field].trim()) || !Array.isArray(article.tags) || !article.tags.every(tag => typeof tag === 'string')) throw new Error(`Invalid reviewed article: ${post.id}`);
    return { id: post.id, slug: post.slug, published_at: post.published_at, title: article.title, excerpt: article.excerpt, content: [article.content, caseStudies[cardId]].filter(Boolean).join('\n\n'), tags: article.tags, reviewed_at: caseStudies[cardId] ? '2026-11-16' : article.reviewed_at, card_id: cardId, deck_id: card.deck_id, image_url: card.image };
  });
  const scheduledPosts = await loadScheduledPosts(cards, posts);
  return { decks: snapshot.decks, cards, posts: [...posts, ...selectPublishedPosts(scheduledPosts, asOf)], scheduledPosts, aliases, entries };
}
