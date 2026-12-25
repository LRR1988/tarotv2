import { useState } from 'react';
import { Heart } from 'lucide-react';
import type { Language } from '../data/translations';
import { canonicalCardId } from '../lib/cardPaths';
import { toggleFavorite, usePersonalLibrary } from '../lib/personalLibrary';

export function FavoriteButton({ cardId, language }: { cardId: string; language: Language }) {
  const { favorites } = usePersonalLibrary();
  const selected = favorites.includes(canonicalCardId(cardId));
  const [temporary, setTemporary] = useState(false);
  const es = language === 'es';
  return <span className="favorite-control"><button className="secondary-action" aria-pressed={selected} onClick={() => setTemporary(!toggleFavorite(cardId))}>
    <Heart size={17} aria-hidden="true" fill={selected ? 'currentColor' : 'none'} />
    {selected ? (es ? 'En favoritas' : 'In favorites') : (es ? 'Guardar favorita' : 'Save favorite')}
  </button>{temporary && <span className="storage-hint" role="status">{es ? 'Guardado solo durante esta sesión.' : 'Saved for this session only.'}</span>}</span>;
}
