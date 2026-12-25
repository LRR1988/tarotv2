-- Semillas para los Mazos (Decks)
INSERT INTO decks (id, name, description, icon, is_active) VALUES
('tarot_master', 'Tarot Maestro', 'Sistema completo de Arcanos para Tiradas Maestras y expansiones.', 'Compass', true),
('nature', 'Oraculo de la Naturaleza', 'Sabiduria de los bosques, rios y montanas.', 'Leaf', true),
('monsters', 'Bestiario Mitico', 'Enfrentate a tus sombras personificadas.', 'Skull', true),
('home', 'Oraculo del Hogar', 'La magia se oculta en lo cotidiano.', 'Home', false),
('trades', 'Oficios Perdidos', 'La maestria en el hacer y el proposito.', 'Hammer', true),
('times', 'Ciclos del Tiempo', 'Navega las estaciones del alma.', 'Watch', false),
('emotions', 'Espejo de Emociones', 'Explora el paisaje de tu mundo interno.', 'Heart', true),
('general_horoscope', 'Circulo de los Astros', 'Canal de chat general del horoscopo diario.', 'Sparkles', false)
ON CONFLICT (id) DO UPDATE SET
name = EXCLUDED.name,
description = EXCLUDED.description,
icon = EXCLUDED.icon,
is_active = EXCLUDED.is_active;

-- Semillas de muestra para Cartas (el contenido completo se carga con *_ingest.sql)
INSERT INTO cards (
    id, deck_id, name, type, image,
    interpretation_past, interpretation_present, interpretation_future,
    question_past, question_present, question_future,
    challenge_past, challenge_present, challenge_future,
    ritual_past, ritual_present, ritual_future,
    invitation
) VALUES
(
    'nature-1', 'nature', 'El Rio', 'nature', 'https://images.unsplash.com/photo-1437482012496-103b1ca4f678?q=80&w=1000&auto=format&fit=crop',
    'Mirando hacia atras, el rio te recuerda que cada obstaculo sorteado te ha dado la forma que tienes hoy.',
    'En tu presente, el rio te ensena a fluir. No luches contra la corriente, encuentra la grieta por donde el agua siempre pasa.',
    'Como preparacion para lo que viene, empieza a suavizar tus aristas; la fluidez sera tu mayor aliada manana.',
    'Que "piedra" en tu vida lograste rodear en el pasado?',
    'Que "piedra" en tu vida podrias rodear hoy en lugar de intentar moverla?',
    'Que bloqueo actual podria resolverse fluyendo en lugar de forzarlo?',
    'Reconoce una situacion pasada en la que elegiste adaptarte.',
    'Escribe tu obstaculo en una pequena piedra y llevala a una fuente de agua o simplemente dejala bajo el grifo.',
    'Prepara una accion pequena para facilitar el flujo de tu proxima etapa.',
    'Respira tres veces y agradece una leccion ya integrada.',
    'Deja que el agua corra sobre la piedra y repite: "Elijo fluir".',
    'Al amanecer, repite una intencion breve de apertura y movimiento.',
    'Que palabra se llevo el rio hoy? Cuentame.'
),
(
    'nature-2', 'nature', 'El Roble', 'nature', 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?q=80&w=1000&auto=format&fit=crop',
    'Tus raices pasadas son las que sostienen tu estructura actual; agradece la profundidad alcanzada en silencio.',
    'Hoy no necesitas moverte con prisa. El Roble crece en silencio, nutriendo su centro antes de tocar el cielo.',
    'Lo que plantas hoy en calma sera la sombra bajo la que otros descansaran en el futuro.',
    'Que raiz interna fortaleciste en el pasado?',
    'Estas nutriendo tus raices o solo te preocupas por las ramas?',
    'Que legado estable deseas construir desde hoy?',
    'Reconoce una etapa en la que tu constancia te sostuvo.',
    'Pasa cinco minutos con los pies descalzos sobre la tierra o toca la corteza de un arbol.',
    'Define una practica semanal de constancia para tu proximo ciclo.',
    'Agradece en voz baja el camino recorrido hasta aqui.',
    'Cierra los ojos y visualiza raices saliendo de tus pies hacia el centro de la tierra.',
    'Escribe una promesa breve de continuidad para el proximo mes.',
    'Que tan profundo llegaste hoy?'
),
(
    'monsters-1', 'monsters', 'El Fenix', 'monsters', 'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?q=80&w=1000&auto=format&fit=crop',
    'Aceptar las cenizas del pasado fue el sacrificio necesario para la luz que hoy empiezas a ver.',
    'El fuego de hoy no viene a destruirte, sino a purificar lo que ya no te sirve para tu siguiente etapa.',
    'De las brasas actuales surgira una version mas brillante y ligera de ti mismo; manten la fe en el proceso.',
    'Que parte de ti ya se transformo tras una caida anterior?',
    'Que parte de ti esta lista para ser consumida por el fuego del cambio?',
    'Que nueva version de ti estas dispuesto a encarnar?',
    'Nombra una perdida pasada que termino fortaleciendo tu identidad.',
    'Escribe un habito que quieras dejar en un papel y quemalo con cuidado.',
    'Disena un pequeno gesto diario para sostener tu renacimiento.',
    'Agradece el aprendizaje oculto de una etapa dificil.',
    'Esparce las cenizas al viento y di: "De lo viejo, surge lo nuevo".',
    'Al cerrar el dia, repite una frase breve de reinicio consciente.',
    'Como se siente el calor del renacimiento?'
)
ON CONFLICT (id) DO UPDATE SET
deck_id = EXCLUDED.deck_id,
name = EXCLUDED.name,
type = EXCLUDED.type,
image = EXCLUDED.image,
interpretation_past = EXCLUDED.interpretation_past,
interpretation_present = EXCLUDED.interpretation_present,
interpretation_future = EXCLUDED.interpretation_future,
question_past = EXCLUDED.question_past,
question_present = EXCLUDED.question_present,
question_future = EXCLUDED.question_future,
challenge_past = EXCLUDED.challenge_past,
challenge_present = EXCLUDED.challenge_present,
challenge_future = EXCLUDED.challenge_future,
ritual_past = EXCLUDED.ritual_past,
ritual_present = EXCLUDED.ritual_present,
ritual_future = EXCLUDED.ritual_future,
invitation = EXCLUDED.invitation;
