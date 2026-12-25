import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import type { OracleCard } from '../data/oracles';
import type { Language } from '../data/translations';
import { createJournalBackup, decodeJournalBackup, previewJournalRestore, restoreJournalBackup, type JournalBackup as Backup, type RestorePreview } from '../lib/journalBackup';
import { localDateKey } from '../lib/storage';

export function JournalBackup({ cards, language }: { cards: OracleCard[]; language: Language }) {
  const es = language === 'es';
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ backup: Backup; preview: RestorePreview } | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  async function download() {
    const { downloadBlob } = await import('../lib/cardSharing');
    downloadBlob(new Blob([JSON.stringify(createJournalBackup(), null, 2)], { type: 'application/json' }), `diario-luz-rey-${localDateKey()}.json`);
    setStatus(es ? 'Copia descargada. Contiene tus notas privadas; guárdala en un lugar de confianza.' : 'Backup downloaded. It contains private notes; keep it somewhere you trust.');
  }
  return <details className="backup-panel"><summary>{es ? 'Copia de seguridad y restauración' : 'Backup and restore'}</summary>
    <p>{es ? 'Lleva tus entradas, favoritas y recorrido a otro navegador. El archivo se lee en tu dispositivo y no se sube a un servidor.' : 'Move your entries, favorites and journey to another browser. The file stays on your device; it is never uploaded.'}</p>
    <div className="action-row"><button className="secondary-action" onClick={download}><Download size={17} />{es ? 'Descargar copia restaurable' : 'Download restorable backup'}</button><button className="secondary-action" disabled={busy || !cards.length} onClick={() => input.current?.click()}><Upload size={17} />{es ? 'Abrir una copia' : 'Open a backup'}</button></div>
    <input ref={input} type="file" accept=".json,application/json" hidden aria-label={es ? 'Archivo de copia del diario' : 'Journal backup file'} onChange={async event => {
      const file = event.target.files?.[0]; event.target.value = ''; setPending(null); setStatus('');
      if (!file) return;
      if (file.size > 2_000_000) { setStatus(es ? 'La copia supera el límite de 2 MB.' : 'The backup exceeds 2 MB.'); return; }
      setBusy(true);
      try { const backup = decodeJournalBackup(await file.text(), cards); setPending({ backup, preview: previewJournalRestore(backup) }); }
      catch { setStatus(es ? 'No es una copia compatible. Elige el archivo JSON descargado desde este diario; el archivo de texto sirve solo para leer.' : 'This backup is not compatible. Choose the JSON exported by this journal; text exports are for reading only.'); }
      finally { setBusy(false); }
    }} />
    {pending && <div className="restore-preview"><h3 className="serif">{es ? 'Antes de añadir la copia' : 'Before adding this backup'}</h3><p>{es ? `${pending.preview.added} entradas nuevas · ${pending.backup.library.favorites.length} favoritas en la copia. Las notas actuales tienen prioridad si hay versiones distintas (${pending.preview.keptNotes}).` : `${pending.preview.added} new entries · ${pending.backup.library.favorites.length} favorites in the backup. Current notes take priority when versions differ (${pending.preview.keptNotes}).`}</p>
      {pending.preview.omitted > 0 && <p>{es ? `${pending.preview.omitted} entradas de la copia no caben en el límite de 365. Se conservan todas las entradas actuales; guarda el archivo original para consultar las restantes.` : `${pending.preview.omitted} imported entries exceed the 365-entry limit. All current entries are kept; retain the original file to read the rest.`}</p>}
      <div className="action-row"><button className="primary-action" onClick={() => { const result = restoreJournalBackup(pending.backup); setPending(null); setStatus(result.persistent ? (es ? `Copia añadida: ${result.preview.added} entradas nuevas. Tus notas actuales se han conservado.` : `Backup added: ${result.preview.added} new entries. Your current notes were kept.`) : (es ? 'La copia está disponible solo durante esta sesión. Descarga una copia antes de cerrar el navegador.' : 'This backup is available for this session only. Download a backup before closing the browser.')); }}>{es ? 'Añadir esta copia' : 'Add this backup'}</button><button className="text-link" onClick={() => setPending(null)}>{es ? 'Cancelar' : 'Cancel'}</button></div></div>}
    <p role="status" className="storage-hint">{busy ? (es ? 'Leyendo la copia…' : 'Reading backup…') : status}</p>
  </details>;
}
