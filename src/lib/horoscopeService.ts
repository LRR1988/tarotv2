import { supabase } from './supabaseClient';

export interface Horoscope {
  sign: string; health: string; money: string; love: string; energy: string; date: string;
}
export const zodiacSigns = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'];

interface InterpretationRequest {
  kind: 'spread' | 'expansion'; cardIds: string[]; language: 'es' | 'en';
  question?: string; spread?: string; sign?: string; area?: string;
}
export async function requestInterpretation(request: InterpretationRequest): Promise<string | null> {
  try {
    const response = await fetch('/api/interpret.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(22000),
    });
    if (!response.ok) return null;
    const result: unknown = await response.json();
    if (result && typeof result === 'object' && 'text' in result && typeof result.text === 'string') return result.text;
  } catch { /* The original card meanings remain available when AI is unavailable. */ }
  return null;
}

export async function fetchDailyHoroscope(sign: string): Promise<Horoscope | null> {
  if (!zodiacSigns.includes(sign)) return null;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase.from('horoscopes').select('sign,health,money,love,energy,date')
      .eq('sign', sign).eq('date', today).abortSignal(AbortSignal.timeout(10000)).maybeSingle();
    if (error || !data || !['health', 'money', 'love', 'energy'].every(key => typeof data[key as keyof typeof data] === 'string')) return null;
    return data as Horoscope;
  } catch { return null; }
}

export async function generateExpansionSynthesis(sign: string, area: string, cardId: string, language: 'es' | 'en'): Promise<string | null> {
  return requestInterpretation({ kind: 'expansion', sign, area, cardIds: [cardId], language });
}
