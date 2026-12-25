import 'dotenv/config';
import { readFile, mkdir, writeFile } from 'node:fs/promises';

const key = process.env.OPENROUTER_API_KEY;
if (!key) throw new Error('OPENROUTER_API_KEY must be configured on the server.');
const snapshot = JSON.parse(await readFile('src/data/contentSnapshot.json', 'utf8'));
const card = snapshot.cards[Math.floor(Math.random() * snapshot.cards.length)];
const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  signal: AbortSignal.timeout(45000),
  body: JSON.stringify({
    model: process.env.OPENROUTER_MODEL || 'openrouter/free',
    max_tokens: 1800,
    messages: [{ role: 'user', content: `Prepara un BORRADOR en español para el blog Oráculo de Luz Rey, inspirado en ${card.name}. Tema: una práctica concreta de reflexión con este símbolo. Ofrece ejemplos cotidianos, preguntas y un ejercicio útil. No inventes historia, fuentes, testimonios ni poderes predictivos. No des consejos médicos o financieros. Evita clickbait y afirmaciones extraordinarias. Escribe en Markdown con un título y secciones. El texto será revisado antes de publicarlo.` }],
  }),
});
if (!response.ok) throw new Error(`Draft generation failed: HTTP ${response.status}`);
const result = await response.json();
const text = result.choices?.[0]?.message?.content;
if (typeof text !== 'string' || text.length < 400) throw new Error('No usable draft was returned.');
await mkdir('drafts', { recursive: true });
const filename = `drafts/${new Date().toISOString().replace(/[:.]/g, '-')}.md`;
await writeFile(filename, `<!-- AI-assisted draft. Editorial review required. Source card: ${card.id}. -->\n\n${text}\n`);
console.log(`Draft saved to ${filename}. Nothing has been published or written to the database.`);
