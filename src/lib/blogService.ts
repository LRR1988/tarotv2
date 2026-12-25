import snapshot from '../data/blogSnapshot.json';

export interface BlogPost {
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    image_url: string;
    tags: string[];
    published_at: string;
    reviewed_at?: string;
    card_id?: string;
    deck_id?: string;
}

const publishedPosts: BlogPost[] = snapshot.posts.map(post => ({
  ...post,
  tags: Array.isArray(post.tags) ? post.tags.filter((tag): tag is string => typeof tag === 'string') : [],
})).sort((a, b) => b.published_at.localeCompare(a.published_at)) as BlogPost[];

export function getPublishedPosts(): BlogPost[] {
  return publishedPosts;
}

export function getBlogPostBySlug(slug: string): BlogPost | null {
  return publishedPosts.find(post => post.slug === slug) ?? null;
}
