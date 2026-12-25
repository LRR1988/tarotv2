import { readFile } from 'node:fs/promises';

export function publicationTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new Error(`Publication time needs an explicit time zone: ${value}`);
  }
  return Date.parse(value);
}

export function selectPublishedPosts(posts, asOf) {
  const cutoff = publicationTime(asOf);
  return posts.filter(post => publicationTime(post.published_at) <= cutoff);
}

export async function loadScheduledPosts(cards, existingPosts) {
  const schedule = JSON.parse(await readFile('content/scheduledPosts.json', 'utf8'));
  const ids = new Set(existingPosts.map(post => post.id));
  const slugs = new Set(existingPosts.map(post => post.slug));
  const posts = [];
  for (const entry of schedule) {
    const card = cards.find(item => item.id === entry.card_id);
    if (!card || !/^[a-z0-9-]+$/.test(entry.slug) || !/^[a-z0-9-]+\.md$/.test(entry.content_file)) throw new Error(`Invalid scheduled article: ${entry.id}`);
    if (ids.has(entry.id) || slugs.has(entry.slug)) throw new Error(`Repeated article ID or URL: ${entry.id}`);
    ids.add(entry.id);
    slugs.add(entry.slug);
    const published = publicationTime(entry.published_at);
    if (['id', 'title', 'excerpt', 'reviewed_at'].some(field => typeof entry[field] !== 'string' || !entry[field].trim()) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.reviewed_at) || !Number.isFinite(Date.parse(entry.reviewed_at)) || Date.parse(entry.reviewed_at) > published) throw new Error(`Incomplete editorial metadata: ${entry.id}`);
    if (!Array.isArray(entry.tags) || !entry.tags.length || entry.tags.some(tag => typeof tag !== 'string' || !tag.trim())) throw new Error(`Invalid article tags: ${entry.id}`);
    const content = (await readFile(`content/posts/${entry.content_file}`, 'utf8')).trim();
    if (!content || /[\uFFFD]|^# /m.test(content)) throw new Error(`Invalid article text or duplicate H1: ${entry.id}`);
    posts.push({ id: entry.id, slug: entry.slug, title: entry.title, excerpt: entry.excerpt, published_at: entry.published_at, reviewed_at: entry.reviewed_at, tags: entry.tags, content, card_id: card.id, deck_id: card.deck_id, image_url: card.image });
  }
  return posts.sort((a, b) => publicationTime(a.published_at) - publicationTime(b.published_at));
}
