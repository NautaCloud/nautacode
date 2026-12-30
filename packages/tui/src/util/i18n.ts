// A message catalog for the terminal UI (NC-017): the connectivity and recovery messages, which carry values. The rest of the
// interface text is translated by `phrases.ts` (NC-029). English is the source and the fallback: a missing Spanish key shows
// the English text, never a blank or a key name.

export type Lang = "en" | "es"

export function detect(env: Readonly<Record<string, string | undefined>> = process.env): Lang {
  const value = env.NAUTACODE_LANG ?? env.LC_ALL ?? env.LC_MESSAGES ?? env.LANG ?? ""
  return value.toLowerCase().startsWith("es") ? "es" : "en"
}

const en = {
  "retry.in": "Retrying in {seconds}s",
  "retry.due": "Retry due",
  "retry.attempt": "attempt {attempt}",
  "connection.degraded": "Trouble reaching {provider}. Trying again.",
  "connection.disconnected": "No connection to {provider}. Your session is saved on this computer; NautaCode keeps trying.",
  "connection.recovering": "{provider} answered again. Confirming the connection.",
  "hint.transport": "Check your network. NautaCode retries on its own.",
  "hint.rateLimit": "The provider is limiting requests. Wait a moment.",
  "hint.auth": "The provider rejected the credential. Reconnect with /connect.",
  "hint.quota": "The provider refused over quota, credit or subscription.",
  "hint.charge": "Retrying may be charged again by the provider.",
  "hint.budget": "The task budget is used up. Send a new message to start another task.",
  "outage.long": "You were offline for {minutes} minutes. Files may have changed since your last message; check before the agent continues.",
  "hint.incomplete": "The response was cut off. What arrived is kept above; a retry starts the answer again.",
  "permission.repeat.title": "Run {tool} again?",
  "permission.repeat.note": "It was running when NautaCode stopped, so its effects are unknown. Check the current state first.",
  "permission.expensive.title": "Send an expensive request?",
  "permission.data.title": "Keep using data?",
  "permission.hold.title": "Send the pending request after the outage?",
  "permission.cut.title": "Retry the cut-off answer?",
  "placeholder.todo": "Fix a TODO in the codebase",
  "placeholder.stack": "What is the tech stack of this project?",
  "placeholder.tests": "Fix broken tests",
  "model.connect": "Connect a provider",
  "model.none": "No provider selected",
  "firstrun.title": "First time here? Two steps:",
  "firstrun.connect": "1. Type /connect and choose your model provider.",
  "firstrun.models": "2. Type /models to pick a model, then describe your task.",
  "firstrun.privacy": "Your code and sessions stay on this computer. Only your messages and what the agent reads or runs go to the provider you choose.",
  "firstrun.offline": "Without a connection the agent cannot continue, but your sessions are saved here and resume when it returns.",
  "hint.declined": "The request was not sent because it was declined. Send a message again to ask once more.",
  "transfer.redacted": "Secret hiding is on: {count} possible secrets hidden from the provider so far (best effort).",
  "transfer.redacted.kinds": "Secret hiding is on: {count} possible secrets hidden from the provider so far (best effort): {kinds}.",
  "transfer.line": "Data this session: ↑ {sent} sent, ↓ {received} received",
  "transfer.warn": "⚠ This session has moved {used} of data (your limit is {limit}). This is NautaCode's own count, not your carrier's.",
} as const

export type Key = keyof typeof en

const es: Record<Key, string> = {
  "retry.in": "Reintentando en {seconds} s",
  "retry.due": "Reintento pendiente",
  "retry.attempt": "intento {attempt}",
  "connection.degraded": "Hay problemas para conectar con {provider}. Reintentando.",
  "connection.disconnected":
    "Sin conexión con {provider}. Tu sesión está guardada en esta computadora; NautaCode sigue intentando.",
  "connection.recovering": "{provider} volvió a responder. Confirmando la conexión.",
  "hint.transport": "Revisa tu red. NautaCode reintenta por su cuenta.",
  "hint.rateLimit": "El proveedor está limitando las solicitudes. Espera un momento.",
  "hint.auth": "El proveedor rechazó la credencial. Vuelve a conectar con /connect.",
  "hint.quota": "El proveedor lo rechazó por cuota, crédito o suscripción.",
  "hint.charge": "Reintentar puede volver a cobrarse en el proveedor.",
  "hint.budget": "Se agotó el presupuesto de la tarea. Envía un mensaje nuevo para empezar otra tarea.",
  "outage.long":
    "Estuviste sin conexión {minutes} minutos. Los archivos pueden haber cambiado desde tu último mensaje; revísalos antes de que el agente continúe.",
  "hint.incomplete": "La respuesta se cortó. Lo que llegó se conserva arriba; un reintento empieza la respuesta de nuevo.",
  "permission.repeat.title": "¿Ejecutar {tool} otra vez?",
  "permission.repeat.note": "Se estaba ejecutando cuando NautaCode se detuvo, así que se desconocen sus efectos. Revisa primero el estado actual.",
  "permission.expensive.title": "¿Enviar una solicitud costosa?",
  "permission.data.title": "¿Seguir usando datos?",
  "permission.hold.title": "¿Enviar la solicitud pendiente tras la caída?",
  "permission.cut.title": "¿Reintentar la respuesta cortada?",
  "placeholder.todo": "Arregla un TODO del código",
  "placeholder.stack": "¿Cuál es el stack tecnológico de este proyecto?",
  "placeholder.tests": "Arregla las pruebas que fallan",
  "model.connect": "Conecta un proveedor",
  "model.none": "Ningún proveedor seleccionado",
  "firstrun.title": "¿Primera vez? Dos pasos:",
  "firstrun.connect": "1. Escribe /connect y elige tu proveedor de modelos.",
  "firstrun.models": "2. Escribe /models para elegir un modelo y luego describe tu tarea.",
  "firstrun.privacy":
    "Tu código y tus sesiones se quedan en esta computadora. Al proveedor que elijas solo van tus mensajes y lo que el agente lee o ejecuta.",
  "firstrun.offline":
    "Sin conexión el agente no puede continuar, pero tus sesiones se guardan aquí y se retoman cuando vuelva.",
  "hint.declined": "La solicitud no se envió porque se rechazó. Envía otro mensaje para volver a preguntar.",
  "transfer.redacted": "Ocultar secretos está activo: {count} posibles secretos ocultados al proveedor hasta ahora (mejor esfuerzo).",
  "transfer.redacted.kinds":
    "Ocultar secretos está activo: {count} posibles secretos ocultados al proveedor hasta ahora (mejor esfuerzo): {kinds}.",
  "transfer.line": "Datos de esta sesión: ↑ {sent} enviados, ↓ {received} recibidos",
  "transfer.warn":
    "⚠ Esta sesión ha movido {used} de datos (tu límite es {limit}). Es la cuenta de NautaCode, no la de tu operadora.",
}

export const catalogs: Record<Lang, Record<Key, string>> = { en, es }

/** The `{name}` placeholders of a message. */
export const placeholders = (message: string) => [...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!).sort()

export function translate(lang: Lang, key: Key, params: Readonly<Record<string, string | number>> = {}): string {
  const template = catalogs[lang][key] ?? catalogs.en[key]
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole))
}

export const t = (key: Key, params?: Readonly<Record<string, string | number>>) => translate(detect(), key, params)

const hintKeys: Record<string, Key> = {
  "provider.transport": "hint.transport",
  "provider.rate-limit": "hint.rateLimit",
  "provider.auth": "hint.auth",
  "provider.quota": "hint.quota",
  "budget.exhausted": "hint.budget",
  "request.declined": "hint.declined",
}

/**
 * Extra lines for an error, in `lang`, keyed on the error's stable `type`. The server's own message stays in English and
 * is shown as is. English adds nothing but the note that a response was cut off, since the message already says the rest. Returns an empty list when nothing applies.
 */
export function errorHints(lang: Lang, error: { readonly type: string; readonly message: string }): string[] {
  // The provider's message says the connection was lost while the answer was arriving: part of it was received.
  const cut = error.message.includes("while reading the response") ? [translate(lang, "hint.incomplete")] : []
  if (lang === "en") return cut
  const hints: string[] = [...cut]
  const key = hintKeys[error.type]
  if (key) hints.push(translate(lang, key))
  // core appends this sentence when a retry could be billed twice (see docs/retries.md).
  if (error.message.includes("retrying can be charged again")) hints.push(translate(lang, "hint.charge"))
  return hints
}
