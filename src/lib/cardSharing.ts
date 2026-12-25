import type { OracleCard } from '../data/oracles';
import { cardPath } from './cardPaths';
import { optimizeImageUrl } from './imageUtils';

export type ShareFormat = 'portrait' | 'story';
export type CardPerspective = 'past' | 'present' | 'future';
export const publicCardUrl = (card: OracleCard): string => new URL(cardPath(card), 'https://oraculoluzrey.com').href;

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > width) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// Compose a share layout around the existing illustration; never include journal notes.
export async function createCardImage(card: OracleCard, lens: CardPerspective, format: ShareFormat): Promise<Blob> {
  const art = new Image();
  art.src = optimizeImageUrl(card.image, 1024, card.id);
  await art.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = format === 'story' ? 1920 : 1350;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  const story = format === 'story';
  const height = canvas.height;
  context.fillStyle = '#10160f'; context.fillRect(0, 0, 1080, height);
  context.strokeStyle = '#9e814c'; context.lineWidth = 2; context.strokeRect(36, 36, 1008, height - 72);
  context.strokeStyle = '#56472c'; context.strokeRect(48, 48, 984, height - 96);
  context.textAlign = 'center'; context.textBaseline = 'top';
  context.fillStyle = '#d5b774'; context.font = '26px Georgia, serif';
  context.fillText('ORÁCULO DE LUZ REY', 540, story ? 124 : 90);
  let size = 64;
  let title: string[];
  do { context.font = `${size}px Georgia, serif`; title = wrap(context, card.name, 900); if (title.length <= 2 || size <= 36) break; size -= 2; } while (size >= 36);
  context.fillStyle = '#f1e6ce';
  title.forEach((line, index) => context.fillText(line, 540, (story ? 220 : 162) + index * (size + 8)));
  const artHeight = story ? 930 : 570;
  const artWidth = artHeight * art.naturalWidth / art.naturalHeight;
  context.drawImage(art, (1080 - artWidth) / 2, story ? 365 : 330, artWidth, artHeight);
  context.fillStyle = '#d5b774'; context.font = '22px Georgia, serif';
  context.fillText('UNA PREGUNTA PARA TI', 540, story ? 1380 : 957);
  let questionSize = story ? 46 : 36;
  let lines: string[];
  do { context.font = `${questionSize}px Georgia, serif`; lines = wrap(context, card[`question_${lens}`], 850); if (lines.length * questionSize * 1.4 <= (story ? 280 : 180) || questionSize <= 24) break; questionSize -= 2; } while (questionSize >= 24);
  context.fillStyle = '#f1e6ce';
  lines.forEach((line, index) => context.fillText(line, 540, (story ? 1445 : 1008) + index * questionSize * 1.4));
  context.fillStyle = '#c6bda9'; context.font = '24px Georgia, serif';
  context.fillText('Un símbolo para pensar. Tú eliges el camino.', 540, height - 142);
  context.fillStyle = '#d5b774'; context.font = '28px Georgia, serif';
  context.fillText('oraculoluzrey.com', 540, height - 100);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image export failed')), 'image/png'));
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename;
  document.body.append(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
