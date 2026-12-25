import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Language } from '../data/translations';
import { initializeMeasurement, measurementServerSnapshot, measurementSnapshot, recordPage, setMeasurementConsent, subscribeMeasurement } from '../lib/measurement';

export function Measurement({ language }: { language: Language }) {
  const { pathname } = useLocation();
  const [settings, setSettings] = useState(false);
  const snapshot = useSyncExternalStore(subscribeMeasurement, measurementSnapshot, measurementServerSnapshot);
  const [enabled, choice] = snapshot.split(':');
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const es = language === 'es';
  const visible = settings || (enabled === 'enabled' && choice === 'unknown');
  useEffect(() => { recordPage(pathname); void initializeMeasurement(); }, [pathname]);
  useEffect(() => { if (settings) panel.current?.focus({ preventScroll: true }); }, [settings]);
  function close() {
    // Only restore the footer control when it actually opened these settings.
    // The initial consent banner can appear while the visitor is at the top.
    if (settings) trigger.current?.focus({ preventScroll: true });
    setSettings(false);
  }
  function choose(value: 'accepted' | 'rejected') { setMeasurementConsent(value); close(); }
  return <>
    <button className="text-link measurement-settings" ref={trigger} onClick={() => setSettings(true)}>{es ? 'Preferencias de medición' : 'Measurement preferences'}</button>
    {visible && <section className="measurement-panel" ref={panel} tabIndex={-1} aria-label={es ? 'Preferencias de medición' : 'Measurement preferences'}>
      <h2 className="serif">{es ? '¿Nos ayudas a mejorar este espacio?' : 'Help us improve this space?'}</h2>
      {enabled === 'enabled' ? <>
        <p>{es ? 'Con tu permiso, Google Analytics utiliza cookies para medir visitas, descargas y uso de las cartas. Tus notas y preguntas personales no se envían a la medición. Puedes rechazarla y seguir usando toda la web.' : 'With your permission, Google Analytics uses cookies to measure visits, downloads and card use. Your notes and personal questions are not sent to analytics. You can decline and use the entire site.'}</p>
        {choice === 'accepted' && <p className="quiet-note">{es ? 'Al retirar el permiso se recarga la página. Tus notas guardadas se conservan.' : 'Withdrawing consent reloads the page. Your saved notes are kept.'}</p>}
        <div className="measurement-actions"><button className="secondary-action" onClick={() => choose('rejected')}>{es ? 'Rechazar medición' : 'Decline measurement'}</button><button className="secondary-action" onClick={() => choose('accepted')}>{es ? 'Aceptar medición' : 'Accept measurement'}</button></div>
      </> : <p>{es ? 'La medición de Google Analytics no está activada en esta web.' : 'Google Analytics measurement is not enabled on this site.'}</p>}
      <div className="measurement-links"><Link to="/cookies" onClick={close}>{es ? 'Cookies y privacidad' : 'Cookies and privacy'}</Link>{settings && <button className="text-link" onClick={close}>{es ? 'Cerrar preferencias' : 'Close preferences'}</button>}</div>
    </section>}
  </>;
}
