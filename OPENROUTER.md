# OpenRouter gratuito para las tiradas

## Entregar la clave nueva

1. Entrar en [Claves de OpenRouter](https://openrouter.ai/settings/keys) con la cuenta que utilizaba esta web.
2. Revocar la clave antigua del proyecto, expuesta en la versión anterior. Si no se identifica con seguridad, comprobar su nombre antes de borrar claves de otros proyectos.
3. Crear una clave API normal con el nombre `oraculoluzrey-web`. No hace falta una clave de administración ni una clave por modelo.
4. Abrir `.private/openrouter-key.txt` y sustituir todo su contenido por la clave nueva, en una sola línea, sin comillas ni el prefijo `OPENROUTER_API_KEY=`.
5. Mantener el archivo bajo acceso restringido y fuera del directorio público.

El archivo está excluido de Git mediante `.private/` y queda fuera de `dist/`, que es lo único que empaqueta el despliegue. Es un archivo temporal de texto, no un almacén cifrado. No imprimir su contenido ni copiarlo a documentación, comandos, informes o archivos públicos.

## Acceso a los modelos gratuitos

La configuración instalada utiliza una sola clave y da prioridad a `nex-agi/nex-n2.5-mini:free`, seguido de `nex-agi/nex-n2.5-pro:free` y, como última alternativa, `openrouter/free`. El primero respondió a una prueba de diez cartas en 3,52 segundos con coste cero. Se sustituyó la elección aleatoria como primera opción porque en las pruebas algunos modelos agotaban su presupuesto de razonamiento sin contestar o excedían los 18 segundos de espera de la API.

OpenRouter puede pasar al siguiente modelo cuando el anterior devuelve un error; no se piden tres lecturas en paralelo. [Alternativas automáticas](https://openrouter.ai/docs/guides/routing/model-fallbacks). La última opción, `openrouter/free`, conserva el acceso al conjunto variable de modelos gratuitos compatibles, sin mantener una clave para cada uno. Su selección es aleatoria, de modo que el estilo puede cambiar. [Funcionamiento del selector gratuito](https://openrouter.ai/docs/guides/routing/routers/free-router).

Se puede consultar el [catálogo gratuito](https://openrouter.ai/models?max_price=0). Un modelo de pago no se vuelve gratuito por escribir `:free`: debe existir su variante gratuita en el catálogo. Mantener el selector gratuito y no añadir modelos de pago o complementos con coste para esta puesta en marcha.

## Privacidad de las consultas

Las consultas pueden contener información personal. Revisar las preferencias de privacidad de OpenRouter antes de activar el servicio y mantener deshabilitada la autorización para que proveedores entrenen con las preguntas. Eso puede reducir el conjunto disponible; maximizar el número de modelos no implica autorizar el entrenamiento con las consultas de los visitantes. El proveedor explica que sus ajustes distinguen modelos gratuitos y de pago. [Políticas de los proveedores](https://openrouter.ai/docs/guides/privacy/provider-logging).

## Procedimiento para futuras rotaciones

- Comprobar la validez y cuota sin exponer el secreto; probar una consulta sintética, sin datos personales, usando únicamente el selector gratuito.
- Revisar respuesta en español, tiempo de espera y tratamiento de errores; no prometer disponibilidad permanente de los modelos gratuitos.
- Hacer una copia reciente antes de modificar el alojamiento y guardar la configuración exclusivamente en la carpeta privada situada fuera de `public_html`, según [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).
- Comprobar una tirada completa y el comportamiento sin cuota. No marcar la IA como activada hasta verificarla en producción.
