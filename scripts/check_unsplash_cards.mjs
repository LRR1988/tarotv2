import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

const { data, error } = await supabase.from('cards').select('id,deck_id,name,image');
if (error) {
  console.error('ERROR', error.message);
  process.exit(1);
}

const rows = data || [];
const unsplash = rows.filter(r => String(r.image || '').toLowerCase().includes('unsplash'));
console.log('TOTAL', rows.length);
console.log('UNSPLASH_COUNT', unsplash.length);
for (const r of unsplash) {
  console.log(`${r.deck_id}\t${r.id}\t${r.name}\t${r.image}`);
}
