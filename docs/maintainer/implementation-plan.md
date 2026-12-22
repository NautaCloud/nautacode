# Plan de implementación — de backlog a primera release pública

Estado: **planificado**. Nada de este plan está implementado salvo donde se indica. Fecha: 2026-12-18.

## Progreso (2026-12-22)

Todo el backlog que no depende de la API de NautaCloud ni de la publicación está hecho y las issues correspondientes están cerradas, cada una con el alcance que dice su comentario de cierre. Lo que sigue abierto, y por qué:

| Issue | Estado | Qué falta |
|---|---|---|
| NC-001 provider NautaCloud (#1) | Abierta | La API de NautaCloud AI se pospone. Hay pruebas de contrato contra un servidor falso (#67); falta el contrato real |
| NC-002 inicio de sesión (#2), NC-003 plan y créditos (#3) | Abierta, bloqueada | Dependen del contrato de la API de NautaCloud |
| NC-019 distribución npm (#19) | Abierta | Falta publicar `0.1.0-rc.1` (la prueba de humo de macOS se cancela por falta de capacidad de GitHub) |
| NC-022 instalación offline (#25) | Abierta | Depende de NC-019: los tarballs de npm son el paquete offline |
| NC-029 español completo (#32) | Abierta | La interfaz se traduce solo en parte (`docs/language.md`); quedan unas 900 cadenas de la TUI y la ayuda de la CLI. No bloquea la v1 |

Cerradas desde el 2026-12-21, con su evidencia: #4 #5 #6 #7 #8 #9 #10 #13 #14 #15 #16 #17 #18 #27 #28 #29 #30 #31 #33 #34 #35 #36 #38 #40 #42 #70 #90 #91 #92 #93 #94 (y #11 y #26 como decisiones de producto). Los PRs están en el historial de `dev` (#80 a #119).

## 1. Decisiones tomadas

| Tema | Decisión |
|---|---|
| Meta | Primera release pública con binarios por plataforma. NautaCloud AI **no** bloquea la release. |
| Upstream | NautaCode se separa de `anomalyco/opencode`. No habrá más merges periódicos; los cambios del upstream se traen a mano (cherry-pick) si interesan. |
| Reescritura del historial | Recomendado: **mismo repo + `git filter-repo` + force-push**, conservando el historial de los archivos que siguen existiendo (blame y atribución intactos). Requiere aprobación explícita en el momento del force-push. |
| Ejecución | Claude ejecuta el plan: una issue por rama y por PR. El usuario revisa y mergea cada PR (Claude no mergea). |
| API NautaCloud | En desarrollo. M1 se construye contra un servidor falso local y se conecta cuando haya contrato. |
| Plataformas v1 | Windows x64, Linux x64 (glibc y musl), macOS arm64, macOS x64 y Linux arm64. |
| Binario | Sin `bytecode` (≈140 MB en vez de 200 MB; ≈59 MB en vez de 88 MB con gzip). |
| Distribución | **Solo npm.** El tarball de npm por plataforma también sirve como instalador offline. |
| Firma | Solo checksums SHA-256 en v1. Se documentan las advertencias de Gatekeeper y SmartScreen. |
| Issues M5 | Publicadas NC-020 a NC-039 y NC-041 (#23–#43). **NC-040 (entrevistas) descartada por ahora.** |

## 2. Inventario: 40 issues + 1 PR abierto

- M1–M4: NC-001 a NC-019 (#1–#19).
- M5: NC-020 a NC-039 y NC-041 (#23–#43, 21 issues).
- Descartada: NC-040.
- PR abierto: #22 (binario más ligero), que avanza NC-032.

Tamaño relativo de cada issue: **S** (una sesión), **M** (2–3), **L** (4–6), **XL** (diseño + varias PR).

## 3. Puertas que requieren al usuario

Claude se detiene en cada una hasta tener aprobación explícita:

1. **G1 — Commit del trabajo en curso:** revisar el PR de la rama `fix/tui-remove-opencode-branding`.
2. **G2 — Force-push del historial reescrito:** desactivar temporalmente la protección de `dev`, confirmar que el respaldo existe y aprobar el push.
3. **G3 — Diseño del journal (NC-009):** aprobar el documento de diseño antes de implementar.
4. **G4 — Cuenta npm:** crear la organización/usuario npm, reservar `nautacode` y el scope de plataformas, y configurar la publicación (trusted publishing por OIDC o token en secretos de GitHub). Claude no maneja credenciales.
5. **G5 — Contrato de la API NautaCloud:** cuando exista, validar M1 contra la API real antes de anunciarlo.
6. **G6 — Publicación de la release:** aprobar el `npm publish` final.
7. **Merges:** cada PR lo mergea el usuario.

## 4. Fases

Las fases están en orden de dependencia. Dentro de una fase se pueden alternar issues independientes.

### Fase 0 — Preparación (sin reescribir nada)

| Paso | Qué | Tamaño |
|---|---|---|
| 0.1 | Conciliar el trabajo en curso con el **PR #22** (`chore/smaller-binary`). Los ~116 archivos modificados en `fix/tui-remove-opencode-branding` tocan casi los mismos archivos que #22, y `origin/dev` ya contiene `bf3cc4ba3c` (#21) de esa rama. Comparar el diff local contra #22 y contra `dev`: lo que ya está en #22 se descarta del árbol local y lo nuevo va a su propio PR. Correr typecheck y tests de `cli`, `core`, `tui`, `server` y `util`. **(G1)** | M |
| 0.2 | ~~Publicar las issues de M5~~ **Hecho (2026-12-18):** NC-020 a NC-039 → #23–#42; NC-041 → #43. Pendiente: enlaces en `ROADMAP.md`. | S |
| 0.3 | Fijar la línea base: tamaños (clone, `node_modules`, binario por plataforma), arranque y resultado de los tests por paquete, en `docs/maintainer/baseline.md`. #22 reporta **fallas preexistentes (32 en `cli`, 1 en `server`)**: hay que clasificarlas y arreglarlas o justificarlas antes de usar los tests como red de seguridad. | M |
| 0.4 | Revisar y mergear o cerrar el **PR #22** (es el único abierto) y anunciar la fecha de la reescritura (los forks y ramas quedarán huérfanos). Decidir sobre el costo que trae #22: el TUI deja de resaltar Python, Rust, Go y otros lenguajes. Propuesta: aceptarlo en v1 y abrir una issue para empaquetar gramáticas sin descargarlas. | S |

### Fase 1 — Separación del upstream (NC-038) — **resuelta (2026-12-19) sin reescribir el historial**

Resultado: `dev` solo tiene 11 commits y 13 MB. Los ~670 MB eran de la rama `chore/nautacode-bootstrap` (24.748 commits del upstream), que ya no pertenecía a `dev`. Tras respaldar todo (mirror + bundle verificado) se borraron esa rama y otras 9 ramas de PRs mergeados. Un `git clone` normal baja de ~1 GB a **14 MB** (medido, 2.5 s), sin force-push y sin cambiar hashes. La reescritura con `filter-repo` ya no hace falta; se descarta salvo que el historial de `dev` vuelva a crecer. Detalle en `docs/UPSTREAM.md`.

Plan original (descartado):

| Paso | Qué |
|---|---|
| 1.1 | Respaldo completo: `git clone --mirror` y `git bundle` del repo actual, guardados fuera del repo (y una copia en otro disco). |
| 1.2 | En un clone desechable, `git filter-repo` quitando todas las rutas que no existen en HEAD y los binarios/medios grandes. |
| 1.3 | Verificar que el árbol del nuevo HEAD es idéntico byte a byte al actual; build y tests de los paquetes; escaneo de secretos en el historial resultante. |
| 1.4 | Medir el tamaño real del pack (estimado: ~970 MB → ~280 MB) y registrarlo. |
| 1.5 | **(G2)** Force-push de las ramas y tags que se conservan; reactivar la protección de rama. |
| 1.6 | Documentar en `docs/UPSTREAM.md`: decisión, fecha, hashes antiguos y nuevos, último commit del upstream incluido y cómo traer cambios a mano. Mantener el remoto `upstream` solo para consulta. |
| 1.7 | Guía para reclonar (los clones viejos no se pueden actualizar). |

Nota: GitHub puede conservar objetos antiguos en referencias internas de PRs viejos hasta que haga recolección de basura. Los clones nuevos no los descargan; si hace falta purgarlos, se pide a soporte de GitHub.

### Fase 2 — Cimientos: tamaño, CI y tests de fallas

Se hace antes de las funciones porque todo lo demás se prueba con esto.

| Issue | Qué | Tamaño | Depende de |
|---|---|---|---|
| NC-016 | Harness de inyección de fallas: servidor de inferencia falso (latencia, cortes, SSE parcial, eventos duplicados, 429/503, kill de proceso). | L | — |
| NC-031 | Presupuestos de tamaño y reporte en CI. | S | — |
| NC-041 | Guardia en CI contra archivos grandes o binarios. | S | NC-031 |
| NC-032 | Adelgazar el binario. El **PR #22** ya quita `bytecode`, Iroh y las descargas de gramáticas (204 → 132 MB según #22). Falta: inventario del bundle, carga diferida de lo que no se usa por defecto y medición en Linux y Windows. | M | NC-031, #22 |
| NC-033 | Instalación de contribuidor más ligera: auditar dependencias que solo usan tests (`miniflare`/`workerd`, `drizzle-kit`) y restos de la web app eliminada. **Tras separarse del upstream** se puede quitar lo que solo servía a destinos `workerd`/Cloudflare, siempre que ningún uso local lo necesite. | M | — |
| NC-035 | Reducir y reubicar fixtures grandes. | S | — |
| NC-028 | Auditar el tráfico saliente y dejar sin telemetría por defecto (test que falla ante hosts inesperados). | M | NC-016 |
| NC-021 | Proxy HTTP(S), CA personalizada y redes restringidas. | M | — |
| NC-020 | Comando `nautacode doctor`. | M | NC-021 |

Antes de habilitar workflows se auditan los heredados, como exige `CLAUDE.md`.

### Fase 3 — Resiliencia (núcleo del producto)

| Issue | Qué | Tamaño | Depende de |
|---|---|---|---|
| NC-005 | Gestor de estado de conexión por provider. | M | NC-016 |
| NC-006 | Retry y reconexión seguros (backoff con jitter, Retry-After, aviso de posible cobro doble). | M | NC-005 |
| NC-009 | Journal durable de ejecución. **Primero un documento de diseño (G3)** que extienda la persistencia existente y documente las ventanas de crash; después la implementación. | XL | NC-016 |
| NC-007 | Persistir y recuperar intentos de inferencia interrumpidos. | L | NC-006, NC-009 |
| NC-008 | Cola persistente de instrucciones offline. | M | NC-005 |
| NC-010 | Recuperación tras corte de luz (journal + snapshots, sin rollback destructivo). | L | NC-009 |
| NC-011 | Ejecución offline en batch de tools ya aprobadas. Requiere diseño. | L | NC-009, NC-010 |

### Fase 4 — Integración NautaCloud (contra servidor falso)

| Issue | Qué | Tamaño | Depende de |
|---|---|---|---|
| NC-001 | Provider NautaCloud configurable (URL base, API key, streaming y tool calls), probado contra el fake. | M | NC-016 |
| NC-002 | Login: API key primero; flujo de dispositivo/navegador solo cuando el contrato exista. Credenciales en el almacén del sistema operativo. | M | NC-001 |
| NC-003 | Plan, catálogo y créditos (nunca inventados; estado "desactualizado" sin red). | M | NC-001 |
| NC-004 | Presupuestos por tarea. | M | NC-003 |
| NC-025 | Estimado de costo antes de tareas largas. | S | NC-004 |

**Hasta G5**, el provider NautaCloud se publica marcado como experimental u oculto, y la documentación no lo presenta como disponible.

### Fase 5 — Eficiencia

| Issue | Qué | Tamaño | Depende de |
|---|---|---|---|
| NC-012 | Modo de bajo ancho de banda y métricas de transferencia. | M | NC-005 |
| NC-024 | Medidor de datos por sesión y alertas. | S | NC-012 |
| NC-014 | Recortar outputs de tools y contexto. | M | — |
| NC-013 | Mejor selección de contexto del repo local. | L | — |
| NC-015 | Prompt caching y conteo de tokens. | M | NC-001 |
| NC-027 | Redacción de secretos antes de enviar contexto. | M | — |
| NC-026 | Modo de bajo consumo en la TUI. | S | — |
| NC-039 | Snapshot de modelos: generarlo o hacerlo barato de actualizar, manteniendo el uso offline. | M | NC-032 |

### Fase 6 — Idioma, UX y documentación

| Issue | Qué | Tamaño | Depende de |
|---|---|---|---|
| NC-017 | Textos en español para conectividad y recuperación. | S | NC-005, NC-010 |
| NC-029 | Localización completa al español de la TUI y la CLI. | L | NC-017 |
| NC-030 | Primer uso guiado. | S | NC-020 |
| NC-034 | Guía de contribuidor ligera (clone superficial e instalación mínima, verificada). | S | NC-033, Fase 1 |
| NC-036 | Plantillas de issues y PRs en español. | S | — |
| NC-037 | Curar issues `good first issue`. | S | — |
| NC-018 | Guías de baja conectividad y troubleshooting (solo de lo implementado). | M | Fases 3–5 |

### Fase 7 — Distribución y release v0.1 (solo npm)

| Issue | Qué | Tamaño |
|---|---|---|
| NC-019 | Canal de distribución propio en npm (detalle abajo). | L |
| NC-022 | Instalación offline: el tarball de npm por plataforma, más checksums, se instala con `npm install -g ./archivo.tgz` sin red. Hay que verificarlo en cada plataforma. | M |
| NC-023 | Actualizaciones: sin descarga automática; solo aviso de versión nueva con el tamaño, y actualización vía npm. Adaptar o quitar el updater heredado. | M |

Detalle de NC-019:
- **Nombres:** paquete principal `@nautacloud/nautacode` y paquetes por plataforma `@nautacloud/nautacode-cli-<target>`, bajo el scope de la cuenta npm `nautacloud` (decidido el 2026-12-22; antes se planeaba `nautacode` y `@nautacode/cli-<target>`). El comando que escribe el usuario sigue siendo `nautacode`.
- **Solo se publica la CLI.** `script/pack.ts` hoy empaqueta ~15 paquetes bajo `@opencode/*` (scope ajeno) y `packages/cli/script/pack.ts` usa el comando `opencode`. Ambos se adaptan.
- **Builds en CI** con matriz de runners nativos para las 5 plataformas, más smoke test de instalación, `--version`, desinstalación y convivencia con OpenCode.
- **Checksums SHA-256 y provenance de npm** (`--provenance`) si se usa publicación desde GitHub Actions.
- **Notas de release** con lo implementado y lo planificado bien separados, y advertencias de firma documentadas.
- **G6:** publicación.

Checklist de release (bloqueante):
- [ ] Fases 0–3 y 5–7 cerradas; la Fase 4 cerrada contra el fake.
- [ ] Tests y typecheck de todos los paquetes afectados en verde, incluido el harness de fallas.
- [ ] Instalado y ejecutado en las 5 plataformas desde el tarball de npm, con y sin red.
- [ ] No hay referencias a OpenCode en binario, comando, rutas de datos ni targets de actualización; los avisos MIT y la atribución se mantienen.
- [ ] Auditoría de tráfico saliente aprobada.
- [ ] README en inglés y español sin URLs ni funciones inventadas.

## 5. Forma de trabajo por issue

1. Rama desde `dev` (`feat/nc-0xx-...`, `fix/...`, `docs/...`).
2. Leer el código real y los puntos de extensión antes de diseñar; respetar Schema → Core y Protocol → Server; regenerar `packages/client` si cambia la API.
3. Tests con servicios falsos locales, nunca llamadas pagas ni credenciales reales.
4. Typecheck y tests desde los paquetes afectados.
5. Commits convencionales; un PR por issue que enlace la issue, los tests y la verificación real.
6. Registrar la divergencia deliberada en `docs/UPSTREAM.md` cuando aplique.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| La reescritura pierde algo | Respaldo mirror + bundle, verificación de identidad del árbol y build antes del push. |
| NC-009 mal diseñado arrastra a NC-007, NC-010 y NC-011 | Documento de diseño aprobado (G3) y harness de fallas antes de implementar. |
| La API de NautaCloud cambia | Todo detrás de un adaptador y contra fakes; nada se anuncia hasta G5. |
| Windows sin pruebas hasta ahora | Runner de Windows en CI desde la Fase 2. |
| Quitar `bytecode` se nota en equipos lentos | Medir el arranque en el runner más modesto; la decisión se puede revertir con una línea. |
| npm inaccesible o lento para algunos usuarios | El tarball descargado una vez se comparte por USB/red local (NC-022). |
| Escala del trabajo (~39 issues) | Orden por dependencias; las fases 5 y 6 se pueden recortar si se prioriza publicar antes. |

## 7. Orden de ejecución inmediato

1. 0.1 conciliar el trabajo en curso con el PR #22 → **G1**.
2. 0.4 revisar #22 → merge del usuario.
3. 0.3 línea base y clasificación de las fallas preexistentes.
4. Fase 1 → **G2**.
