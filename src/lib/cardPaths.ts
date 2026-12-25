import type { OracleCard } from '../data/oracles';
import aliases from '../data/cardAliases.json';

export function canonicalCardId(id: string): string {
  return (aliases as Record<string, string>)[id] ?? id;
}

export function slugify(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-');
}
export function cardPath(card: Pick<OracleCard, 'deck_id' | 'id' | 'name'>): string {
  const id = canonicalCardId(card.id);
  return card.deck_id === 'tarot_master' ? `/spread/archive/${id}` : `/archive/${id}`;
}
