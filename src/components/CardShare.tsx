import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Download, Share2, X } from 'lucide-react';
import type { OracleCard } from '../data/oracles';
import type { Language } from '../data/translations';
import type { ShareFormat, CardPerspective } from '../lib/cardSharing';
import { useDialog } from '../hooks/useDialog';
import { cardPath } from '../lib/cardPaths';
import { measure } from '../lib/measurement';

export function CardShare({ card, language, lens = 'present' }: { card: OracleCard; language: Language; lens?: CardPerspective }) {
  const [open, setOpen] = useState(false);
  return <><button className="secondary-action" onClick={() => { setOpen(true); measure('card_share_open'); }}><Share2 size={17} aria-hidden="true" />{language === 'es' ? 'Compartir carta' : 'Share card'}</button>
    {open && createPortal(<ShareDialog card={card} language={language} lens={lens} onClose={() => setOpen(false)} />, document.body)}</>;
}

function ShareDialog({ card, language, lens, onClose }: { card: OracleCard; language: Language; lens: CardPerspective; onClose: () => void }) {
  const es = language === 'es';
  const titleId = useId();
  const [format, setFormat] = useState<ShareFormat>('portrait');
  const [preview, setPreview] = useState<{ url: string; blob: Blob; format: ShareFormat } | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ref = useDialog(true, onClose);
  const ready = preview?.format === format ? preview : null;
  const filename = `${card.id}-${lens}-${format}.png`;
  const url = new URL(cardPath(card), 'https://oraculoluzrey.com').href;
  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | undefined;
    import('../lib/cardSharing').then(mod => mod.createCardImage(card, lens, format)).then(blob => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setPreview({ url: objectUrl, blob, format }); setError(false);
    }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [card, lens, format, attempt]);

  async function copyLink() {
    try { await navigator.clipboard.writeText(url); measure('card_link_copy'); setStatus(es ? 'Enlace copiado.' : 'Link copied.'); }
    catch { setStatus(es ? `Puedes copiar este enlace: ${url}` : `Copy this link: ${url}`); }
  }
  async function shareFile() {
    if (!ready) return;
    const file = new File([ready.blob], filename, { type: 'image/png' });
    try {
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: card.name, text: `${card[`question_${lens}`]}\n${url}` });
        measure('card_share', { format });
      } else { const { downloadBlob } = await import('../lib/cardSharing'); downloadBlob(ready.blob, filename); measure('card_download', { format }); setStatus(es ? 'Imagen descargada. Puedes adjuntarla en tu aplicación favorita.' : 'Image downloaded. Attach it in your favorite app.'); }
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === 'AbortError')) setStatus(es ? 'No se pudo compartir. Puedes descargar la imagen o copiar el enlace.' : 'Unable to share. Download the image or copy the link.');
    }
  }
  return <div className="share-overlay" onClick={event => { if (event.target === event.currentTarget) onClose(); }}><div className="share-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} tabIndex={-1}>
    <header><div><p className="eyebrow">{es ? 'UNA CARTA QUE VIAJA' : 'A CARD TO PASS ON'}</p><h2 className="serif" id={titleId}>{es ? 'Comparte otra perspectiva' : 'Share another perspective'}</h2></div><button className="icon-button" onClick={onClose} aria-label={es ? 'Cerrar' : 'Close'}><X size={22} /></button></header>
    <div className="share-dialog-grid"><div className="share-preview" aria-busy={!ready && !error}>{ready ? <img src={ready.url} alt={es ? `Vista previa de ${card.name}` : `Preview of ${card.name}`} /> : <p role="status">{error ? (es ? 'No se pudo preparar la imagen.' : 'Unable to prepare image.') : (es ? 'Preparando tu imagen…' : 'Preparing your image…')}</p>}</div>
      <div className="share-options"><p>{es ? 'La ilustración y una pregunta para quien la reciba. Tus notas del diario se quedan contigo.' : 'The artwork and a question for the recipient. Your journal notes stay with you.'}</p>
        <label>{es ? 'Formato' : 'Format'}<select value={format} onChange={event => { setFormat(event.target.value as ShareFormat); setError(false); setStatus(''); }}><option value="portrait">{es ? 'Publicación · 4:5' : 'Post · 4:5'}</option><option value="story">{es ? 'Historia · 9:16' : 'Story · 9:16'}</option></select></label>
        {error && <button className="secondary-action" onClick={() => { setError(false); setAttempt(value => value + 1); }}>{es ? 'Reintentar' : 'Try again'}</button>}
        <button className="primary-action" disabled={!ready} onClick={shareFile}><Share2 size={17} />{es ? 'Compartir imagen' : 'Share image'}</button>
        <button className="secondary-action" disabled={!ready} onClick={async () => { if (ready) { const { downloadBlob } = await import('../lib/cardSharing'); downloadBlob(ready.blob, filename); measure('card_download', { format }); setStatus(es ? 'Imagen descargada.' : 'Image downloaded.'); } }}><Download size={17} />{es ? 'Descargar imagen' : 'Download image'}</button>
        <button className="text-link" onClick={copyLink}><Copy size={16} />{es ? 'Copiar enlace de la carta' : 'Copy card link'}</button>
        <p className="storage-hint" role="status">{status}</p>
      </div></div>
  </div></div>;
}
