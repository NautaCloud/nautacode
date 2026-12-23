// The command help in Spanish (NC-029). English is the source: the description in the command definition is the key, and a
// description that is not listed is printed unchanged. Only the help text is translated; flags, command names and error
// messages from the parser stay as they are. `test/help-language.test.ts` checks that every key is still in the source.

import { CliOutput } from "effect/cli"

export function detect(env: Readonly<Record<string, string | undefined>> = process.env): "en" | "es" {
  const value = env.NAUTACODE_LANG ?? env.LC_ALL ?? env.LC_MESSAGES ?? env.LANG ?? ""
  return value.toLowerCase().startsWith("es") ? "es" : "en"
}

export const headings: Readonly<Record<string, string>> = {
  DESCRIPTION: "DESCRIPCIÓN",
  USAGE: "USO",
  ARGUMENTS: "ARGUMENTOS",
  FLAGS: "OPCIONES",
  "GLOBAL FLAGS": "OPCIONES GLOBALES",
  SUBCOMMANDS: "SUBCOMANDOS",
  EXAMPLES: "EJEMPLOS",
}

export const descriptions: Readonly<Record<string, string>> = {
  "ACP embedded context": "Contexto incrustado de ACP",
  "Add a machine and print a one-time join string": "Agregar una máquina e imprimir una cadena de unión de un solo uso",
  "Add an MCP server to your configuration": "Agregar un servidor MCP a tu configuración",
  "Additional allowed CORS origin (repeat for multiple origins)": "Origen CORS adicional permitido (repítelo para varios orígenes)",
  "Agent to use": "Agente que se usará",
  "Authenticate with an OAuth-capable remote MCP server": "Autenticarse con un servidor MCP remoto compatible con OAuth",
  "Authentication method ID": "ID del método de autenticación",
  "Auto-approve permissions that are not explicitly denied": "Aprobar automáticamente los permisos que no estén denegados explícitamente",
  "Available effort levels for this model": "Niveles de esfuerzo disponibles para este modelo",
  "Check package plugins for updates": "Buscar actualizaciones de los plugins de paquetes",
  "Command and arguments for a local server, passed after --": "Comando y argumentos de un servidor local, tras --",
  "Compact the session": "Compactar la sesión",
  "Configured package target": "Paquete configurado",
  "Configured package target; omit to update all outdated plugins": "Paquete configurado; omítelo para actualizar todos los plugins desactualizados",
  "Connect an integration (alias for auth login)": "Conectar una integración (alias de auth login)",
  "Connect to a server URL instead of the background service": "Conectar a la URL de un servidor en lugar del servicio en segundo plano",
  "Continue the last session": "Continuar la última sesión",
  "Create the session archived so it stays out of session lists (useful for scripted or CI runs)": "Crear la sesión archivada para que no aparezca en las listas (útil en scripts o ejecuciones de CI)",
  "Credential ID or label (opens an account picker when omitted)": "ID o etiqueta de la credencial (si se omite, abre un selector de cuentas)",
  "Debugging and troubleshooting tools": "Herramientas de depuración y diagnóstico",
  "Delete a session and its child sessions": "Eliminar una sesión y sus sesiones hijas",
  "Diagnose connection, proxy, certificate, clock, disk and permission problems": "Diagnosticar problemas de conexión, proxy, certificado, reloj, disco y permisos",
  "Directory in which to import the session": "Directorio en el que importar la sesión",
  "Directory to start NautaCode in": "Directorio en el que iniciar NautaCode",
  "Directory to write the snapshot into instead of the server's log directory": "Directorio donde escribir la instantánea, en lugar del directorio de registros del servidor",
  "Environment variable for a local server, as name=value": "Variable de entorno de un servidor local, como nombre=valor",
  "Environment variable name": "Nombre de la variable de entorno",
  "Environment variable value": "Valor de la variable de entorno",
  "Export session data as JSON": "Exportar los datos de una sesión como JSON",
  "File to attach to the message": "Archivo que se adjunta al mensaje",
  "Filter by project ID, or use \".\" for the current project": "Filtrar por ID de proyecto, o usar \".\" para el proyecto actual",
  "Fork the session before continuing": "Bifurcar la sesión antes de continuar",
  "Fork the session when continuing": "Bifurcar la sesión al continuar",
  "Get service configuration": "Ver la configuración del servicio",
  "HTTP header for a remote server, as name=value": "Cabecera HTTP de un servidor remoto, como nombre=valor",
  "Import session data from a JSON file or URL": "Importar los datos de una sesión desde un archivo JSON o una URL",
  "Include built-in server plugins": "Incluir los plugins integrados del servidor",
  "Install a plugin and add it to the global configuration": "Instalar un plugin y agregarlo a la configuración global",
  "Installation method to use": "Método de instalación que se usará",
  "Integration ID or name": "ID o nombre de la integración",
  "Integration ID or name (exports every integration when omitted)": "ID o nombre de la integración (si se omite, exporta todas)",
  "Integration ID, name, or well-known provider URL": "ID, nombre o URL conocida del proveedor de la integración",
  "JSON Schema for CLI configuration": "Esquema JSON de la configuración de la CLI",
  "JSON file or URL to import": "Archivo JSON o URL que se importa",
  "JSON file to import (reads stdin when omitted)": "Archivo JSON que se importa (si se omite, lee la entrada estándar)",
  "Limit replay to the newest N messages (default: 200)": "Limitar la reproducción a los N mensajes más recientes (predeterminado: 200)",
  "Limit to N most recent sessions (default: 100)": "Limitar a las N sesiones más recientes (predeterminado: 100)",
  "List all agents": "Listar todos los agentes",
  "List all available models": "Listar todos los modelos disponibles",
  "List configuration sources": "Listar las fuentes de configuración",
  "List configured MCP servers and their status": "Listar los servidores MCP configurados y su estado",
  "List machines": "Listar las máquinas",
  "List plugins": "Listar los plugins",
  "List top-level sessions in the current project, newest first": "Listar las sesiones de primer nivel del proyecto actual, las más recientes primero",
  "Make a request to the running server": "Hacer una solicitud al servidor en ejecución",
  "Manage MCP (Model Context Protocol) servers": "Administrar servidores MCP (Model Context Protocol)",
  "Manage plugins": "Administrar plugins",
  "Manage remote machines": "Administrar máquinas remotas",
  "Manage sessions": "Administrar sesiones",
  "Manage the background server": "Administrar el servidor en segundo plano",
  "Message to send": "Mensaje que se envía",
  "Model to use in the format provider/model": "Modelo que se usará, con el formato proveedor/modelo",
  "Model to use in the format provider/model#variant": "Modelo que se usará, con el formato proveedor/modelo#variante",
  "Name of the MCP server": "Nombre del servidor MCP",
  "Name of the machine": "Nombre de la máquina",
  "NautaCode command line interface": "Interfaz de línea de comandos de NautaCode",
  "Number of rows in detailed sections": "Número de filas en las secciones detalladas",
  "OpenAPI operation ID, or an HTTP method followed by a path": "ID de operación de OpenAPI, o un método HTTP seguido de una ruta",
  "OpenAPI path or query parameter": "Parámetro de ruta o de consulta de OpenAPI",
  "Output format": "Formato de salida",
  "Output statistics as JSON": "Mostrar las estadísticas como JSON",
  "Output the report as JSON": "Mostrar el informe como JSON",
  "Pair through the OpenTunnel remote address, enabling remote access if needed (exposes the server to the internet)": "Emparejar mediante la dirección remota de OpenTunnel, activando el acceso remoto si hace falta (expone el servidor a internet)",
  "Print logs to stderr (server logs require --standalone)": "Imprimir los registros en stderr (los del servidor requieren --standalone)",
  "Print one-time links to connect a browser or app": "Imprimir enlaces de un solo uso para conectar un navegador o una app",
  "Print only one path: db, home, data, config, cache, state, tmp, bin, log, repos": "Imprimir una sola ruta: db, home, data, config, cache, state, tmp, bin, log, repos",
  "Print shell completion script": "Imprimir el script de autocompletado del shell",
  "Prompt to use": "Prompt que se usará",
  "Provider URL to test; repeat to test several. No other host is contacted": "URL del proveedor que se prueba; repítela para probar varias. No se contacta ningún otro host",
  "Provider form answer (key=value; repeat for multiple fields)": "Respuesta del formulario del proveedor (clave=valor; repítela para varios campos)",
  "Redact sensitive transcript and file data": "Ocultar datos sensibles de la transcripción y de los archivos",
  "Reload configuration": "Recargar la configuración",
  "Remove a machine": "Quitar una máquina",
  "Remove a plugin from global configuration": "Quitar un plugin de la configuración global",
  "Remove stored OAuth credentials for an MCP server": "Quitar las credenciales OAuth guardadas de un servidor MCP",
  "Replace the key of an already-paired machine": "Reemplazar la clave de una máquina ya emparejada",
  "Request body": "Cuerpo de la solicitud",
  "Request header in name:value form": "Cabecera de la solicitud con el formato nombre:valor",
  "Restart the background server": "Reiniciar el servidor en segundo plano",
  "Restore session history on resume and resize (disable with --no-replay)": "Restaurar el historial de la sesión al reanudar y al cambiar el tamaño (se desactiva con --no-replay)",
  "Run NautaCode with a message": "Ejecutar NautaCode con un mensaje",
  "Run `nautacode auth login` in the terminal": "Ejecutar `nautacode auth login` en la terminal",
  "Run auth login instead of starting the server": "Ejecutar auth login en lugar de iniciar el servidor",
  "Run with a private server instead of the background service": "Ejecutar con un servidor privado en lugar del servicio en segundo plano",
  "Service setting or env": "Ajuste del servicio o variable de entorno",
  "Session ID to continue, or to create if it does not exist": "ID de la sesión que se continúa, o que se crea si no existe",
  "Session ID to delete": "ID de la sesión que se elimina",
  "Session ID to export": "ID de la sesión que se exporta",
  "Session title": "Título de la sesión",
  "Set service configuration": "Definir la configuración del servicio",
  "Sets the minimum log level": "Define el nivel mínimo de registro",
  "Setting value or environment variable name": "Valor del ajuste o nombre de la variable de entorno",
  "Show a calendar year": "Mostrar un año natural",
  "Show background server status": "Mostrar el estado del servidor en segundo plano",
  "Show cost and token details": "Mostrar el detalle de costo y tokens",
  "Show every detailed section": "Mostrar todas las secciones detalladas",
  "Show global paths (data, config, cache, state)": "Mostrar las rutas globales (datos, configuración, caché, estado)",
  "Show help information": "Mostrar la ayuda",
  "Show lifetime statistics": "Mostrar las estadísticas de toda la vida",
  "Show model usage": "Mostrar el uso por modelo",
  "Show shareable usage statistics": "Mostrar estadísticas de uso para compartir",
  "Show the last N days; 0 means today": "Mostrar los últimos N días; 0 significa hoy",
  "Show thinking blocks": "Mostrar los bloques de razonamiento",
  "Show tool reliability": "Mostrar la fiabilidad de las herramientas",
  "Show version information": "Mostrar la versión",
  "Show what would be removed without removing": "Mostrar qué se eliminaría sin eliminarlo",
  "Skip confirmation prompts": "Omitir las confirmaciones",
  "Start a new session in a new git worktree, optionally with this name": "Iniciar una sesión nueva en un worktree de git nuevo, opcionalmente con este nombre",
  "Start an Agent Client Protocol server": "Iniciar un servidor del Agent Client Protocol",
  "Start the background server": "Iniciar el servidor en segundo plano",
  "Start the minimal interactive interface": "Iniciar la interfaz interactiva mínima",
  "Start the v2 API and web server": "Iniciar la API v2 y el servidor web",
  "Start wizard mode for a command": "Iniciar el modo asistente para un comando",
  "Stop running commands and port forwards instead of waiting for them": "Detener los comandos y los reenvíos de puerto en curso en lugar de esperarlos",
  "Stop the background server": "Detener el servidor en segundo plano",
  "URL for a remote MCP server": "URL de un servidor MCP remoto",
  "Uninstall is unavailable until NautaCode has an independent installer": "La desinstalación no está disponible hasta que NautaCode tenga un instalador independiente",
  "Unset service configuration": "Borrar la configuración del servicio",
  "Update a machine's worker": "Actualizar el worker de una máquina",
  "Update every online machine": "Actualizar todas las máquinas en línea",
  "Update package plugins": "Actualizar los plugins de paquetes",
  "Updates are unavailable until NautaCode has an independent release channel": "Las actualizaciones no están disponibles hasta que NautaCode tenga un canal de versiones independiente",
  "Version to upgrade to (with or without a leading v)": "Versión a la que se actualiza (con o sin v inicial)",
  "Wait until each machine reconnects on the new version": "Esperar a que cada máquina se reconecte con la versión nueva",
  "Worker version to update to, such as 0.2.0 (default: the one this server recommends)": "Versión del worker a la que se actualiza, como 0.2.0 (predeterminada: la que recomienda este servidor)",
  "Write a heap snapshot of the running server and print its path": "Escribir una instantánea de memoria del servidor en ejecución e imprimir su ruta",
  "Write to the global config instead of the project config": "Escribir en la configuración global en lugar de la del proyecto",
  "configured package specifier": "especificador del paquete configurado",
  "connect an integration": "conectar una integración",
  "import credentials exported by auth export": "importar las credenciales exportadas por auth export",
  "list integrations and credentials": "listar las integraciones y las credenciales",
  "log out of a saved account": "cerrar la sesión de una cuenta guardada",
  "manage integrations and credentials": "administrar integraciones y credenciales",
  "npm registry or Git package specifier": "especificador de paquete de npm o de Git",
  "print stored credentials, including secrets, as JSON": "imprimir como JSON las credenciales guardadas, incluidos los secretos",
  "switch the active account for an integration": "cambiar la cuenta activa de una integración"
}

const longestFirst = Object.keys(descriptions).sort((left, right) => right.length - left.length)
const headingLine = /^((?:\u001b\[[0-9;]*m)*)(DESCRIPTION|USAGE|ARGUMENTS|FLAGS|GLOBAL FLAGS|SUBCOMMANDS|EXAMPLES)\b/

/** Translates the section headings and the known descriptions of a help text. Anything else is returned as it was. */
export function localizeHelp(text: string, lang: "en" | "es" = detect()): string {
  if (lang !== "es") return text
  return text
    .split("\n")
    .map((line) => {
      const heading = headingLine.exec(line)
      if (heading) return line.replace(headingLine, (_, color: string, name: string) => color + headings[name])
      for (const key of longestFirst) if (line.includes(key)) line = line.replaceAll(key, descriptions[key]!)
      return line.replaceAll("(choices: ", "(valores: ").replaceAll("<subcommand>", "<subcomando>").replaceAll("[flags]", "[opciones]").replaceAll("(optional)", "(opcional)")
    })
    .join("\n")
}

/** A help formatter that prints Spanish when the language is Spanish. `undefined` means the default output is kept. */
export function formatter(colors: boolean, lang: "en" | "es" = detect()): CliOutput.Formatter | undefined {
  if (lang !== "es") return undefined
  const base = CliOutput.defaultFormatter({ colors })
  return { ...base, formatHelpDoc: (doc) => localizeHelp(base.formatHelpDoc(doc), lang) }
}
