# Trabajar con una conexión lenta o inestable

Versión en español de [`docs/low-connectivity.md`](../low-connectivity.md). Dice lo que NautaCode hace hoy cuando la red va lenta, se cae o se va la luz, lo que puedes revisar tú mismo y lo que **todavía no** está disponible. Todo lo de "Lo que funciona hoy" está implementado y cubierto por una prueba o una medición documentada.

## El límite básico

NautaCode corre en tu máquina, pero **el modelo corre de forma remota**. Sin conexión el agente no puede decidir qué hacer a continuación: nada en NautaCode genera decisiones nuevas sin red. Lo que sí puede hacer es sobrevivir a la interrupción y seguir cuando vuelve el enlace.

## Lo que funciona hoy

| Situación | Qué hace NautaCode | Detalles |
|---|---|---|
| Se cae el enlace durante una solicitud | Reintenta con espera creciente. Si no se puede alcanzar el host (DNS, sin ruta) sigue intentando hasta **1 hora** (configurable hasta un día) con `NAUTACODE_OFFLINE_WAIT_MINUTES` | [`retries.md`](../retries.md), [`offline-queue.md`](../offline-queue.md) |
| Un reintento podría cobrarte dos veces | El error que se muestra con el reintento avisa de que repetir puede cobrarse de nuevo | [`retries.md`](../retries.md) |
| Quieres saber si el proveedor responde | `nautacode doctor --url <proveedor>` distingue DNS, conexión rechazada, tiempo agotado, TLS, proxy, límite de uso y reloj | [`network.md`](../network.md) |
| Estás detrás de un proxy o un certificado de empresa | Funcionan `HTTP(S)_PROXY`, `NO_PROXY` y `NODE_EXTRA_CA_CERTS` | [`network.md`](../network.md) |
| El proceso muere o la máquina se reinicia a mitad de una tarea | El servidor administrado retoma el turno huérfano al arrancar (máximo 10 veces por turno). Una herramienta que se estaba ejecutando se le informa al modelo como "efectos desconocidos, revisa el estado antes de repetir" | [`design/execution-journal.md`](../design/execution-journal.md) |
| Se va la luz | Las confirmaciones se escriben con `synchronous = FULL` por defecto, así que se conserva el registro de lo que se ejecutó. El mantenedor lo comprobó con un corte real | [`design/execution-journal.md`](../design/execution-journal.md) |
| Tienes que instalar sin internet | Instala desde el archivo de la versión o los tarballs de npm, con sumas de verificación | [`install-offline.md`](../install-offline.md) |
| Quieres saber qué sale de tu máquina | Solo las solicitudes al proveedor que configuraste, más lo que tú pidas | [`outbound-traffic.md`](../outbound-traffic.md) |
| Actualizaciones | NautaCode nunca busca actualizaciones; instala tú una versión nueva con npm | [`updates.md`](../updates.md) |
| Cuánto dato gastas | Contador de datos por sesión (se conserva tras reiniciar), con aviso y pausa opcionales | [`transfer.md`](../transfer.md) |
| Cuánto dinero gastas | Presupuesto por tarea y pregunta antes de una solicitud costosa | [`budgets.md`](../budgets.md) |
| No quieres que salgan secretos | Ocultar formatos conocidos de credenciales antes de enviar (opcional, mejor esfuerzo) | [`secrets.md`](../secrets.md) |

## Solución de problemas

Ejecuta primero `nautacode doctor --url https://tu-proveedor.example`. Imprime `[ok]`, `[warn]` o `[FAIL]` por cada comprobación, en inglés o español (según `LANG`).

| Ves | Causa probable | Prueba |
|---|---|---|
| `the name could not be resolved (DNS)` | No hay internet, el host está mal escrito o el proxy no responde | Revisa la conexión y el nombre; si hay `HTTPS_PROXY`, revisa el proxy y `NO_PROXY` |
| `connection refused` | Nada escucha ahí, o un cortafuegos lo bloquea | Revisa la URL y el puerto |
| `no answer within 10 s` | El enlace es muy lento o está bloqueado | Inténtalo más tarde; revisa el proxy |
| `the TLS certificate was not accepted` | Un proxy de empresa vuelve a firmar HTTPS, o el reloj del sistema está mal | Apunta `NODE_EXTRA_CA_CERTS` al archivo de la CA de la empresa; corrige fecha y hora. Nunca desactives la verificación |
| `the proxy requires authentication` (407) | El proxy pide credenciales | Ponlas en la URL del proxy: `http://usuario:clave@host:puerto` |
| `reachable but rate limited` (429) | El proveedor te está limitando | Espera; los reintentos repetidos pueden costar dinero |
| `The system clock differs from the server` | Fecha u hora incorrectas | Corrige el reloj: rompe TLS y el inicio de sesión |
| `Only N MB free` | Poco disco | Libera espacio antes de tareas largas; las sesiones lo necesitan |
| Un paso del agente dice que los efectos de una herramienta son desconocidos | El proceso se detuvo mientras corría | Mira los archivos y procesos que toca antes de pedir que se repita |
| La respuesta se cortó | La conexión se perdió con la respuesta a medias | Se vuelve a pedir desde el principio; puede cobrarse otra vez. Hay una opción para elegir entre reintentar o conservar lo recibido |

## Privacidad al pedir ayuda

El informe de `doctor` reduce las URL a protocolo y host y nunca lee credenciales, pero imprime las rutas de tus carpetas locales, que pueden contener tu nombre de usuario. Léelo antes de pegarlo en una issue.

## No disponible

No cuentes con esto: reanudar una respuesta interrumpida desde donde se cortó (#7; una respuesta cortada empieza de nuevo, [`interrupted-responses.md`](../interrupted-responses.md)), una comprobación archivo por archivo de que tu mensaje sigue vigente tras una caída larga (#8; hay un recordatorio y una pausa opcional, [`offline-queue.md`](../offline-queue.md)), ejecutar herramientas sin conexión y sin el modelo (#11; se decidió no hacerlo en la v1, [`offline-batch.md`](../offline-batch.md)), mostrar plan y créditos (#3, necesita la API de NautaCloud), conteo de caché de prompts (#15) e interfaz completamente en español (#32, [`language.md`](../language.md)).
