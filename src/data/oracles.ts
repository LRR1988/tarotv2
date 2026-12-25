import snapshot from './deckSnapshot.json';

export interface OracleCard {
  id: string;
  name: string;
  type: string;
  image: string;

  // Dynamic temporal variations
  interpretation_past: string;
  interpretation_present: string;
  interpretation_future: string;

  question_past: string;
  question_present: string;
  question_future: string;

  challenge_present: string;
  focus?: string;
  daily_description?: string;
  deck_id?: string;

  // Tarot System Metadata
  card_type?: 'major' | 'minor' | 'court';
  rank?: 'paje' | 'caballero' | 'reina' | 'rey';
  suit?: 'bastos' | 'copas' | 'espadas' | 'oros';
  number?: number; // 0-22 for major, 1-10 for minor
}

export interface OracleDeck {
  id: string;
  name: string;
  description: string;
  icon: string;
  isActive: boolean;
  cards: OracleCard[];
}

// Published content ships with the site, so cards remain available without a live database request.
export const fetchOracleDecks = async (): Promise<OracleDeck[]> => {
  return snapshot.decks.filter(deck => deck.is_active).map(deck => ({
    ...deck,
    isActive: true,
    name: deck.id === 'trades' ? 'Oficios Perdidos' : deck.name,
    cards: snapshot.cards.filter(card => card.deck_id === deck.id).map(card => ({
      ...card,
      card_type: (card.card_type ?? undefined) as OracleCard['card_type'],
      rank: (card.rank ?? undefined) as OracleCard['rank'],
      suit: (card.suit ?? undefined) as OracleCard['suit'],
      number: card.number ?? undefined,
      daily_description: card.daily_description ?? undefined,
    })),
  })).filter(deck => deck.cards.length > 0);
};

export const ORACLE_DECKS: OracleDeck[] = [
  {
    id: 'tarot_master',
    name: 'Tarot Maestro',
    description: 'El sistema completo de 78 Arcanos y Sabiduría Universal.',
    icon: 'Compass',
    isActive: true, // Set to true to make it visible
    cards: []
  },
  {
    id: 'nature',
    name: 'Oráculo de la Naturaleza',
    description: 'Sabiduría de los bosques, ríos y montañas.',
    icon: 'Leaf',
    isActive: true,
    cards: []
  },
  {
    id: 'monsters',
    name: 'Bestiario Mítico',
    description: 'Enfréntate a tus sombras personificadas.',
    icon: 'Skull',
    isActive: true,
    cards: []
  },
  {
    id: 'home',
    name: 'Oráculo del Hogar',
    description: 'La magia se oculta en lo cotidiano.',
    icon: 'Home',
    isActive: false,
    cards: []
  },
  {
    id: 'trades',
    name: 'Oficios Perdidos',
    description: 'La maestría en el hacer y el propósito.',
    icon: 'Hammer',
    isActive: true,
    cards: []
  },
  {
    id: 'times',
    name: 'Ciclos del Tiempo',
    description: 'Navega las estaciones del alma.',
    icon: 'Watch',
    isActive: false,
    cards: []
  },
  {
    id: 'emotions',
    name: 'Espejo de Emociones',
    description: 'Explora el paisaje de tu mundo interno.',
    icon: 'Heart',
    isActive: true,
    cards: []
  }
];
