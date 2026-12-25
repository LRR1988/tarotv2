import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEditedContent } from '../scripts/editorial-content.mjs';
import { selectPublishedPosts, publicationTime } from '../scripts/scheduled-content.mjs';

test('a scheduled post enters the public catalog at its Madrid publication time, never before', () => {
  const posts = [{ id: 'first', published_at: '2026-11-23T09:00:00+01:00' }, { id: 'second', published_at: '2026-11-30T09:00:00+01:00' }];
  assert.deepEqual(selectPublishedPosts(posts, '2026-11-23T07:59:59Z'), []);
  assert.deepEqual(selectPublishedPosts(posts, '2026-11-23T08:00:00Z').map(post => post.id), ['first']);
  assert.deepEqual(selectPublishedPosts(posts, '2026-11-30T08:00:00Z').map(post => post.id), ['first', 'second']);
  assert.throws(() => publicationTime('2026-11-23T09:00:00'), /explicit time zone/);
});

test('the five reviewed articles publish progressively and keep the nineteen existing URLs', async () => {
  const baseline = await loadEditedContent({ asOf: '2026-11-16T00:00:00Z' });
  assert.equal(baseline.posts.length, 19);
  assert.equal(baseline.scheduledPosts.length, 5);
  for (let index = 0; index < baseline.scheduledPosts.length; index++) {
    const post = baseline.scheduledPosts[index];
    const edition = await loadEditedContent({ asOf: post.published_at });
    assert.equal(edition.posts.length, 20 + index);
    for (const existing of baseline.posts) assert.deepEqual(edition.posts.find(item => item.id === existing.id), existing);
    for (const later of baseline.scheduledPosts.slice(index + 1)) assert.ok(!edition.posts.some(item => item.id === later.id));
  }
});
