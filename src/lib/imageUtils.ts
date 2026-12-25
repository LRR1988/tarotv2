import reviewedImages from '../../content/cardImages.json';

const UNSPLASH_HOST = 'images.unsplash.com';
const LEGACY_HOST_FIXES: Record<string, string> = {
    'https://images.unsplash.com/photo-1437482012496-103b1ca4f678?q=80&w=1000&auto=format&fit=crop':
        'https://oraculoluzrey.com/assets/cards/natture/rio.webp',
    'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?q=80&w=1000&auto=format&fit=crop':
        'https://oraculoluzrey.com/assets/cards/natture/roble.webp',
    'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?q=80&w=1000&auto=format&fit=crop':
        'https://oraculoluzrey.com/assets/cards/monsters/fenix.webp',
};

export function optimizeImageUrl(url: string, width = 800, cardId?: string): string {
    url = (reviewedImages as Record<string, string>)[cardId ?? ''] ?? url;
    if (!url) return url;
    const cleaned = url.trim();
    const forced = LEGACY_HOST_FIXES[cleaned];
    const resolved = forced || cleaned;

    try {
        const parsed = new URL(resolved);
        const host = parsed.hostname.toLowerCase();

        if (host.includes(UNSPLASH_HOST)) {
            parsed.searchParams.set('auto', 'format');
            parsed.searchParams.set('fit', 'crop');
            parsed.searchParams.set('q', '80');
            parsed.searchParams.set('w', String(width));
            return parsed.toString();
        }

        if (host === 'oraculoluzrey.com') {
            // The original Roble URL returns an HTML document, not an image.
            return parsed.pathname === '/assets/cards/natture/roble.webp' ? '/card-back.svg' : parsed.pathname;
        }
        if (host === 'image.pollinations.ai') return '/card-back.svg';

        return resolved;
    } catch {
        return resolved;
    }
}
