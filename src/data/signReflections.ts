import type { Horoscope } from '../lib/horoscopeService';

// Undated writing prompts: no planetary calculations or daily forecasts.
const readings: Record<string, [string, string, string, string]> = {
  Aries: [
    'La imagen del comienzo invita a observar el ritmo. Antes de añadir una actividad, mira cuál puedes reducir o aplazar. Empezar con menos deja margen para comprobar cómo te resulta.',
    'Una idea nueva puede necesitar una prueba antes que una compra. Anota qué puedes ensayar con materiales disponibles y qué información justificaría dedicarle más recursos.',
    'Tomar la iniciativa en una conversación no exige resolverla de inmediato. Formula una petición concreta y deja espacio para escuchar la respuesta, incluso si necesita tiempo.',
    'Elige una acción que puedas terminar en quince minutos. Después decide si conviene continuar, ajustar el plan o parar. El primer paso puede ser una prueba, no una promesa de constancia.',
  ],
  Tauro: [
    'La imagen de una base estable invita a revisar tu entorno. Elige un pequeño ajuste que haga más cómoda una tarea: despejar un espacio, preparar lo necesario o dejar una pausa entre actividades.',
    'Distingue conservar algo porque lo utilizas de conservarlo por inercia. Antes de sustituir un recurso, observa qué función cumple y si sigue respondiendo a una necesidad real.',
    'Un acuerdo estable también admite revisión. Piensa en una costumbre compartida que antes resultaba útil y pregunta si sigue funcionando para todas las personas implicadas.',
    'Prepara un apoyo para una actividad que quieres mantener. Puede ser un lugar o un horario flexible. Comprueba su utilidad en un intento antes de convertirlo en una regla.',
  ],
  'Géminis': [
    'La curiosidad permite observar cuántas cosas reclaman tu atención. Haz una pausa entre tareas y decide cuál necesita una respuesta ahora y cuál puede quedar anotada para después.',
    'Comparar opciones ayuda si sabes qué estás comparando. Escribe dos criterios importantes y una incógnita. Busca esa información antes de seguir acumulando alternativas.',
    'Distingue lo que escuchaste de la conclusión que sacaste. Si una frase admite varias lecturas, una pregunta breve puede aclararla mejor que completar la conversación por tu cuenta.',
    'Escoge una idea que te interese y conviértela en una pregunta comprobable. Explórala durante un rato y deja un registro de lo aprendido, aunque no abra otro proyecto.',
  ],
  'Cáncer': [
    'La imagen del refugio invita a revisar qué condiciones te ayudan a hacer una pausa. Identifica una que puedas preparar y reconoce las que requieren apoyo o acuerdos con otras personas.',
    'Cuidar lo compartido no implica asumir todos sus costes. Haz visible qué recursos aporta cada persona y qué reparto sería posible, sin suponer que todos tienen la misma disponibilidad.',
    'Preguntar qué necesita alguien puede ser más útil que anticiparlo. Ofrece una ayuda concreta que puedas sostener y acepta que quizá la otra persona prefiera otra cosa.',
    'Observa una responsabilidad que has asumido por costumbre. Decide si quieres mantenerla, compartirla o renegociarla. Tu disposición a cuidar también necesita límites comprensibles.',
  ],
  Leo: [
    'La imagen de hacerse visible invita a observar cuándo actúas para disfrutar y cuándo para cumplir expectativas. Reserva una actividad que no necesite ser mostrada ni evaluada.',
    'Antes de dedicar recursos a algo vistoso, pregunta qué uso tendrá después. Puedes valorar la belleza y reconocer los costes de conservar o mantener lo que eliges.',
    'Compartir una alegría no obliga a que los demás sientan lo mismo. Explica qué te importa, escucha sus circunstancias y evita convertir el reconocimiento en una exigencia.',
    'Da forma a una idea para enseñarla como borrador. Pide una opinión sobre un aspecto concreto. La respuesta puede ayudarte a ajustar el trabajo sin decidir su valor por ti.',
  ],
  Virgo: [
    'El cuidado de los detalles invita a distinguir mejorar de revisar sin final. Elige una señal suficiente para dar una tarea por terminada y dejar espacio a otra necesidad.',
    'Revisa un pequeño gasto de mantenimiento o una tarea pendiente de organización. Busca entender su utilidad, sin convertir cada decisión cotidiana en una optimización permanente.',
    'Una sugerencia puede recibirse mejor si primero preguntas si la otra persona quiere ayuda. Escuchar sin corregir también puede formar parte de una relación cuidadosa.',
    'Escoge un procedimiento que repites y simplifica un solo paso. Prueba si el cambio reduce trabajo o crea otro problema. Conserva la posibilidad de volver atrás.',
  ],
  Libra: [
    'La imagen del equilibrio invita a observar una distribución concreta de tiempo. Equilibrar no siempre significa repartir a partes iguales; una necesidad temporal puede requerir más espacio.',
    'Al comparar dos opciones, anota qué ganas y a qué renuncias en cada una. Si falta un dato decisivo, identifica cómo obtenerlo antes de pedirte una elección definitiva.',
    'Un desacuerdo puede ser claro y respetuoso. Formula qué necesitas, qué puedes ofrecer y qué todavía no puedes prometer. El acuerdo requiere que las diferencias puedan expresarse.',
    'Prueba una decisión reversible sobre algo pequeño. Ponle un momento de revisión para que buscar equilibrio no se convierta en esperar una opción sin inconvenientes.',
  ],
  Escorpio: [
    'Mirar bajo la superficie invita a reconocer cuándo profundizar y cuándo descansar de una pregunta. No todo necesita resolverse en la misma sesión de reflexión.',
    'Revisa un compromiso que se ha mantenido sin volver a hablar de él. Comprueba las condiciones antes de deducir que debes continuarlo porque ya has dedicado recursos.',
    'La intimidad necesita elección y límites. Decide qué quieres compartir y qué prefieres reservar. Respetar esa misma elección en otra persona evita confundir cercanía con acceso a todo.',
    'Escribe qué parte de un cambio ya ha ocurrido y qué queda por decidir. Trabaja sobre una decisión pendiente en lugar de intentar controlar todas las consecuencias a la vez.',
  ],
  Sagitario: [
    'La imagen de ampliar horizontes invita a variar una rutina de forma accesible. Una experiencia nueva no necesita ser intensa ni exigir un viaje para aportar otra perspectiva.',
    'Antes de ampliar un proyecto, distingue el entusiasmo por la posibilidad del compromiso que podrás sostener. Anota qué necesitaría una prueba y qué quedaría fuera de ella.',
    'Pregunta cómo entiende otra persona una idea que das por evidente. Escuchar su contexto puede ampliar una conversación sin obligarte a compartir todas sus conclusiones.',
    'Elige algo que quieras aprender y concreta una primera exploración. Después resume qué descubriste y qué pregunta sigue abierta. Aprender también puede terminar en cambiar de interés.',
  ],
  Capricornio: [
    'Sostener un camino invita a revisar el coste de la continuidad. Identifica un descanso o un relevo que el plan necesita; no lo trates solo como premio al terminar.',
    'Distingue los recursos que ya están comprometidos de los que puedes dedicar a otra tarea. Un plan útil reconoce los límites antes de convertirlos en obligaciones.',
    'Cumplir acuerdos y expresar necesidades pueden ir juntos. Si una responsabilidad ha cambiado, explica qué puedes mantener y qué parte requiere una nueva conversación.',
    'Divide una meta en un siguiente paso y una condición para revisarlo. Si cambia el contexto, ajustar el camino puede ser más responsable que mantenerlo por haberlo anunciado.',
  ],
  Acuario: [
    'Tomar distancia permite mirar una rutina desde fuera. Pregunta qué parte elegiste y cuál sigues por costumbre, sin exigir que toda tu vida sea diferente.',
    'Una solución nueva también necesita mantenimiento. Antes de sustituir una herramienta, comprueba quién la utilizará, qué problema resuelve y qué nuevas tareas introduce.',
    'Pertenecer a un grupo no exige coincidir en todo. Propón una colaboración concreta y distingue los acuerdos necesarios de las preferencias que pueden seguir siendo distintas.',
    'Comparte una idea como hipótesis que se pueda probar. Escoge una señal que mostraría si ayuda y otra que te haría cambiarla. Deja que la experiencia modifique el diseño.',
  ],
  Piscis: [
    'La imaginación invita a observar qué te ofrece descanso y qué te mantiene dando vueltas. Elige una actividad acotada y comprueba cómo te encuentras al terminar.',
    'Da una forma visible a una idea antes de comprometer recursos: un boceto, una lista o un ejemplo. Lo concreto puede mostrar necesidades que la imagen inicial no incluía.',
    'Comprender una emoción ajena no obliga a asumirla como responsabilidad propia. Puedes escuchar, preguntar qué apoyo se desea y explicar hasta dónde puedes acompañar.',
    'Recoge una intuición y sepárala de los hechos disponibles. Conviértela en una pregunta o una prueba pequeña. Una impresión puede iniciar la exploración sin decidir el resultado.',
  ],
};

export function getSymbolicHoroscope(sign: string): Horoscope | null {
  const entry = readings[sign];
  return entry ? { sign, date: '', health: entry[0], money: entry[1], love: entry[2], energy: entry[3] } : null;
}
