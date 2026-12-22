# Working while offline: what can and cannot run / Trabajar sin conexion

Decision for v1 (NC-011), recorded 2026-12-22: **there is no offline batch mode, and none is planned for v1.**

The agent decides each next step by calling a remote model, so without a connection it cannot choose new actions. What can continue is only what was **already received in full and already authorized**: a tool call the model finished sending and you allowed keeps running to its end; a half-received call is never run (`docs/interrupted-responses.md`). Anything that needs the next model answer waits, and the turn retries the provider for an hour by default (`docs/offline-queue.md`).

A queue of commands you approve in advance, to run with no model, is a different feature (you would be writing a script). If you want that, use your shell or a task runner; NautaCode does not try to replace them.

El agente decide cada paso llamando a un modelo remoto, asi que sin conexion no puede elegir acciones nuevas. Solo sigue lo que ya llego completo y ya estaba autorizado; una llamada a medias nunca se ejecuta. No hay modo por lotes sin conexion en v1.
