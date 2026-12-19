// `nautacode doctor`: local, read-only diagnostics for connectivity problems (NC-020).
//
// It only contacts hosts the user passes with --url, never one the user did not choose, and it never prints
// credentials: URLs are redacted and credential variables are reported as present or absent only.

export type Status = "ok" | "warn" | "fail"
export type Lang = "en" | "es"

type Text = { readonly en: string; readonly es: string }

export type Result = {
  readonly id: string
  readonly status: Status
  readonly message: Text
  readonly hint?: Text
}

export type Deps = {
  readonly env: Readonly<Record<string, string | undefined>>
  readonly now: () => number
  readonly exists: (path: string) => Promise<boolean>
  /** Rejects when the directory is not writable. Must leave nothing behind. */
  readonly probeWrite: (dir: string) => Promise<void>
  readonly freeBytes: (path: string) => Promise<number | undefined>
  readonly fetch: (url: string, init: { readonly signal: AbortSignal }) => Promise<Response>
}

const MB = 1024 * 1024
export const LOW_DISK_WARN = 500 * MB
export const LOW_DISK_FAIL = 50 * MB
export const CLOCK_WARN_MS = 2 * 60_000
export const CLOCK_FAIL_MS = 10 * 60_000
export const REQUEST_TIMEOUT_MS = 10_000

const text = (en: string, es: string): Text => ({ en, es })

export function detectLang(env: Readonly<Record<string, string | undefined>>): Lang {
  const value = env.NAUTACODE_LANG ?? env.LC_ALL ?? env.LC_MESSAGES ?? env.LANG ?? ""
  return value.toLowerCase().startsWith("es") ? "es" : "en"
}

/**
 * Keeps only the protocol and host. Credentials, path, query and fragment are dropped because provider URLs can embed
 * keys or tokens in the path (for example webhook and gateway URLs), so only the origin is safe to print or paste.
 */
export function redactUrl(raw: string) {
  try {
    const url = new URL(raw)
    return `${url.protocol}//${url.host}`
  } catch {
    return "<invalid url>"
  }
}

const redactProxy = (raw: string) => {
  try {
    const url = new URL(raw)
    return `${url.protocol}//${url.username || url.password ? "***@" : ""}${url.host}`
  } catch {
    return "<invalid url>"
  }
}

export async function checkPaths(paths: Readonly<Record<string, string>>, deps: Deps): Promise<Result[]> {
  const results: Result[] = []
  for (const [name, dir] of Object.entries(paths)) {
    if (!(await deps.exists(dir))) {
      results.push({
        id: `path.${name}`,
        status: "warn",
        message: text(`${name} directory does not exist yet: ${dir}`, `El directorio ${name} aun no existe: ${dir}`),
        hint: text("It is created on first use.", "Se crea la primera vez que se usa."),
      })
      continue
    }
    const writable = await deps.probeWrite(dir).then(
      () => true,
      () => false,
    )
    results.push(
      writable
        ? {
            id: `path.${name}`,
            status: "ok",
            message: text(`${name} directory is writable: ${dir}`, `El directorio ${name} es escribible: ${dir}`),
          }
        : {
            id: `path.${name}`,
            status: "fail",
            message: text(`${name} directory is not writable: ${dir}`, `El directorio ${name} no es escribible: ${dir}`),
            hint: text("Check the permissions and the owner of that directory.", "Revisa los permisos y el dueno de ese directorio."),
          },
    )
  }
  return results
}

export async function checkDisk(dir: string, deps: Deps): Promise<Result> {
  const free = await deps.freeBytes(dir).catch(() => undefined)
  if (free === undefined) {
    return {
      id: "disk",
      status: "warn",
      message: text("Could not read the free disk space.", "No se pudo leer el espacio libre en disco."),
    }
  }
  const amount = `${(free / MB).toFixed(0)} MB`
  if (free < LOW_DISK_FAIL) {
    return {
      id: "disk",
      status: "fail",
      message: text(`Only ${amount} free where NautaCode stores data.`, `Solo hay ${amount} libres donde NautaCode guarda datos.`),
      hint: text("Free space before running long tasks; sessions and checkpoints need it.", "Libera espacio antes de tareas largas; las sesiones y los puntos de control lo necesitan."),
    }
  }
  if (free < LOW_DISK_WARN) {
    return {
      id: "disk",
      status: "warn",
      message: text(`Low disk space: ${amount} free.`, `Poco espacio en disco: ${amount} libres.`),
    }
  }
  return { id: "disk", status: "ok", message: text(`${amount} free on disk.`, `${amount} libres en disco.`) }
}

const PROXY_VARIABLES = ["HTTPS_PROXY", "HTTP_PROXY", "ALL_PROXY"] as const

export async function checkProxy(deps: Deps): Promise<Result[]> {
  const results: Result[] = []
  const configured = PROXY_VARIABLES.flatMap((name) => {
    const value = deps.env[name] ?? deps.env[name.toLowerCase()]
    return value ? [[name, value] as const] : []
  })
  if (configured.length === 0) {
    results.push({ id: "proxy", status: "ok", message: text("No proxy configured.", "No hay proxy configurado.") })
  }
  for (const [name, value] of configured) {
    const valid = (() => {
      try {
        const url = new URL(value)
        return url.protocol === "http:" || url.protocol === "https:"
      } catch {
        return false
      }
    })()
    results.push(
      valid
        ? { id: `proxy.${name}`, status: "ok", message: text(`${name} = ${redactProxy(value)}`, `${name} = ${redactProxy(value)}`) }
        : {
            id: `proxy.${name}`,
            status: "fail",
            message: text(`${name} is not a valid http(s) URL.`, `${name} no es una URL http(s) valida.`),
            hint: text("Use the form http://host:port (credentials as user:password@host).", "Usa el formato http://host:puerto (credenciales como usuario:clave@host)."),
          },
    )
  }
  const ca = deps.env.NODE_EXTRA_CA_CERTS
  if (ca) {
    results.push(
      (await deps.exists(ca))
        ? { id: "ca", status: "ok", message: text(`Extra CA bundle found: ${ca}`, `Se encontro el paquete de CA adicional: ${ca}`) }
        : {
            id: "ca",
            status: "fail",
            message: text(`NODE_EXTRA_CA_CERTS points to a missing file: ${ca}`, `NODE_EXTRA_CA_CERTS apunta a un archivo que no existe: ${ca}`),
            hint: text("Fix the path or unset the variable.", "Corrige la ruta o quita la variable."),
          },
    )
  }
  return results
}

export function usesProxy(env: Readonly<Record<string, string | undefined>>, url: URL) {
  const proxy =
    url.protocol === "https:"
      ? (env.HTTPS_PROXY ?? env.https_proxy ?? env.ALL_PROXY ?? env.all_proxy)
      : (env.HTTP_PROXY ?? env.http_proxy ?? env.ALL_PROXY ?? env.all_proxy)
  if (!proxy) return false
  const bypass = (env.NO_PROXY ?? env.no_proxy ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean)
  const host = url.hostname.toLowerCase()
  return !bypass.some((entry) => entry === "*" || host === entry.replace(/^\./, "") || host.endsWith(`.${entry.replace(/^\./, "")}`))
}

type Reachability = { readonly result: Result; readonly serverDate?: number }

const CERT_CODES = [
  "SELF_SIGNED_CERT",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "CERT_HAS_EXPIRED",
  "UNABLE_TO_GET_ISSUER_CERT",
  "ERR_TLS_CERT",
  "CERTIFICATE",
]

export async function checkUrl(raw: string, deps: Deps): Promise<Reachability> {
  const id = `url.${redactUrl(raw)}`
  const shown = redactUrl(raw)
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return {
      result: {
        id,
        status: "fail",
        message: text("Not a valid URL.", "No es una URL valida."),
        hint: text("Pass a full URL such as https://api.example.com.", "Pasa una URL completa, por ejemplo https://api.example.com."),
      },
    }
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { result: { id, status: "fail", message: text(`${shown}: only http and https URLs are supported.`, `${shown}: solo se admiten URLs http y https.`) } }
  }

  const started = deps.now()
  try {
    const response = await deps.fetch(url.toString(), { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    const ms = deps.now() - started
    const serverDate = Date.parse(response.headers.get("date") ?? "")
    const where = `${shown} (HTTP ${response.status}, ${ms} ms)`
    const date = Number.isFinite(serverDate) ? serverDate : undefined
    if (response.status === 407) {
      return {
        serverDate: date,
        result: {
          id,
          status: "fail",
          message: text(`${where}: the proxy requires authentication.`, `${where}: el proxy requiere autenticacion.`),
          hint: text("Put the credentials in the proxy URL: http://user:password@host:port.", "Pon las credenciales en la URL del proxy: http://usuario:clave@host:puerto."),
        },
      }
    }
    if (response.status === 429) {
      return {
        serverDate: date,
        result: {
          id,
          status: "warn",
          message: text(`${where}: reachable but rate limited.`, `${where}: alcanzable pero con limite de uso.`),
          hint: text("Wait and retry; repeated retries can cost money.", "Espera y reintenta; reintentar de mas puede costar dinero."),
        },
      }
    }
    if (response.status >= 500) {
      return {
        serverDate: date,
        result: {
          id,
          status: "warn",
          message: text(`${where}: the server reported an error.`, `${where}: el servidor reporto un error.`),
          hint: text("The host is reachable; the problem is on the provider side.", "El host es alcanzable; el problema esta del lado del proveedor."),
        },
      }
    }
    const note =
      response.status === 401 || response.status === 403
        ? text("reachable (credentials not checked).", "alcanzable (no se verificaron credenciales).")
        : text("reachable.", "alcanzable.")
    return { serverDate: date, result: { id, status: "ok", message: text(`${where}: ${note.en}`, `${where}: ${note.es}`) } }
  } catch (error) {
    return { result: classifyError(id, shown, error, usesProxy(deps.env, url)) }
  }
}

function classifyError(id: string, shown: string, error: unknown, proxied: boolean): Result {
  const code = String((error as { code?: unknown })?.code ?? "")
  const name = String((error as { name?: unknown })?.name ?? "")
  const haystack = `${code} ${name} ${(error as { message?: unknown })?.message ?? ""}`.toUpperCase()
  if (name === "TimeoutError" || haystack.includes("TIMEOUT") || haystack.includes("TIMEDOUT")) {
    return {
      id,
      status: "fail",
      message: text(`${shown}: no answer within ${REQUEST_TIMEOUT_MS / 1000} s.`, `${shown}: sin respuesta en ${REQUEST_TIMEOUT_MS / 1000} s.`),
      hint: text("The connection is very slow or blocked. Check the network and any proxy.", "La conexion esta muy lenta o bloqueada. Revisa la red y el proxy."),
    }
  }
  if (haystack.includes("ENOTFOUND") || haystack.includes("EAI_AGAIN")) {
    return {
      id,
      status: "fail",
      message: text(`${shown}: the name could not be resolved (DNS).`, `${shown}: no se pudo resolver el nombre (DNS).`),
      hint: proxied
        ? text("A proxy is configured; check that it is reachable and that NO_PROXY is right.", "Hay un proxy configurado; revisa que sea alcanzable y que NO_PROXY este bien.")
        : text("Check the spelling of the host, your DNS server and your internet connection.", "Revisa el nombre del host, tu servidor DNS y tu conexion a internet."),
    }
  }
  if (haystack.includes("REFUSED")) {
    return {
      id,
      status: "fail",
      message: text(`${shown}: connection refused.`, `${shown}: conexion rechazada.`),
      hint: text("Nothing is listening there, or a firewall blocks it.", "Nada escucha ahi, o un firewall lo bloquea."),
    }
  }
  if (CERT_CODES.some((item) => haystack.includes(item))) {
    return {
      id,
      status: "fail",
      message: text(`${shown}: the TLS certificate was not accepted.`, `${shown}: no se acepto el certificado TLS.`),
      hint: text(
        "If a company proxy re-signs HTTPS, set NODE_EXTRA_CA_CERTS to its CA file. Also check the system clock. Never disable verification.",
        "Si un proxy de la empresa re-firma el HTTPS, define NODE_EXTRA_CA_CERTS con su archivo de CA. Revisa tambien el reloj del sistema. Nunca desactives la verificacion.",
      ),
    }
  }
  if (haystack.includes("RESET") || haystack.includes("ECONNRESET") || haystack.includes("CLOSED")) {
    return {
      id,
      status: "fail",
      message: text(`${shown}: the connection was closed unexpectedly.`, `${shown}: la conexion se cerro de forma inesperada.`),
      hint: text("An unstable link or a middlebox dropped it. Try again.", "Un enlace inestable o un equipo intermedio la corto. Intenta de nuevo."),
    }
  }
  return {
    id,
    status: "fail",
    message: text(`${shown}: the request failed (${code || name || "unknown error"}).`, `${shown}: la solicitud fallo (${code || name || "error desconocido"}).`),
  }
}

export function checkClock(serverDates: readonly number[], now: number): Result | undefined {
  if (serverDates.length === 0) return undefined
  const skew = Math.max(...serverDates.map((date) => Math.abs(now - date)))
  const minutes = (skew / 60_000).toFixed(1)
  if (skew >= CLOCK_FAIL_MS) {
    return {
      id: "clock",
      status: "fail",
      message: text(`The system clock differs from the server by about ${minutes} minutes.`, `El reloj del sistema difiere del servidor en unos ${minutes} minutos.`),
      hint: text("Fix the date and time: wrong clocks break TLS and sign-in.", "Corrige la fecha y la hora: un reloj incorrecto rompe TLS y el inicio de sesion."),
    }
  }
  if (skew >= CLOCK_WARN_MS) {
    return {
      id: "clock",
      status: "warn",
      message: text(`The system clock differs from the server by about ${minutes} minutes.`, `El reloj del sistema difiere del servidor en unos ${minutes} minutos.`),
    }
  }
  return { id: "clock", status: "ok", message: text("The system clock matches the server.", "El reloj del sistema coincide con el servidor.") }
}

export async function run(input: {
  readonly paths: Readonly<Record<string, string>>
  readonly dataDir: string
  readonly urls: readonly string[]
  readonly deps: Deps
}): Promise<Result[]> {
  const results = [...(await checkPaths(input.paths, input.deps)), await checkDisk(input.dataDir, input.deps), ...(await checkProxy(input.deps))]
  const reachable = await Promise.all(input.urls.map((url) => checkUrl(url, input.deps)))
  results.push(...reachable.map((item) => item.result))
  const clock = checkClock(
    reachable.flatMap((item) => (item.serverDate === undefined ? [] : [item.serverDate])),
    input.deps.now(),
  )
  if (clock) results.push(clock)
  if (input.urls.length === 0) {
    results.push({
      id: "urls",
      status: "ok",
      message: text("No provider URL given, so no network check was made.", "No se indico una URL de proveedor, asi que no se hizo ninguna prueba de red."),
      hint: text("Run: nautacode doctor --url https://your-provider.example", "Ejecuta: nautacode doctor --url https://tu-proveedor.example"),
    })
  }
  return results
}

export const exitCode = (results: readonly Result[]) => (results.some((item) => item.status === "fail") ? 1 : 0)

const MARK: Record<Status, string> = { ok: "[ok]  ", warn: "[warn]", fail: "[FAIL]" }

/** Status words, not only colors, so the report is readable without color and by screen readers. */
export function render(results: readonly Result[], lang: Lang) {
  const lines = results.flatMap((item) => [
    `${MARK[item.status]} ${item.message[lang]}`,
    ...(item.hint && item.status !== "ok" ? [`       -> ${item.hint[lang]}`] : item.hint ? [`       ${item.hint[lang]}`] : []),
  ])
  const failed = results.filter((item) => item.status === "fail").length
  const warned = results.filter((item) => item.status === "warn").length
  lines.push(
    "",
    lang === "es"
      ? `${failed} fallo(s), ${warned} advertencia(s). Puedes pegar este informe en una issue: las URLs se reducen a protocolo y host y no se leen credenciales.`
      : `${failed} failure(s), ${warned} warning(s). You can paste this report in an issue: URLs are reduced to protocol and host and no credentials are read.`,
  )
  return lines.join("\n")
}
