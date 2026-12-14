# Mantener Auditweft con Codex y criterio propio

Trabaja en una rama local y un almacén desechable. Antes de delegar escribe el resultado que esperas observar. Después lee el diff completo y repite personalmente la comprobación importante. La [guía oficial de AGENTS.md](https://developers.openai.com/codex/guides/agents-md/) explica cómo aportar contexto al agente. El [archivo del proyecto](../AGENTS.md) concreta las restricciones y los comandos. No pegues claves, evidencias privadas ni informes de clientes en el chat.

## Nueve prácticas, de lectura a publicación

1. **Orientarte.** Pide «Sigue AD-001 desde examples/directory.json hasta el informe técnico. Indica archivos, funciones y datos que se conservan. No edites nada». Abre cada función y comprueba dónde se calcula el valor y dónde se presenta.
2. **Investigar un fallo.** Pide «Elimina min_length solo en una copia de la segunda instantánea de una prueba. Reproduce qué cambia al comparar». Antes de ver el resultado escribe tu predicción. Debe cambiar la cobertura. Si se marca como corregido, detén la revisión y conserva la prueba.
3. **Implementar una mejora.** Pide «Añade un filtro por criticidad del activo sin alterar los pesos. Conserva la búsqueda por departamento». Define de antemano el número de resultados de una combinación usando el JSON sintético. Revisa por qué la criticidad empresarial y la gravedad de un control son conceptos distintos.
4. **Revisar el diff.** Pide «Revisa git diff con foco en filtrado, accesibilidad y filtraciones de información. Para cada problema incluye archivo, línea, reproducción y consecuencia». Comprueba cada observación. Desestima las que no resistan una prueba. Usa también git status para detectar archivos nuevos que no aparezcan en el diff.
5. **Diseñar pruebas.** Pide «Propón una tabla para valores ausentes, cero, falso y tipo incorrecto. Implementa una prueba parametrizada que falle si se acepta true como entero». Ejecuta primero el caso aislado y luego toda la suite. Python puede comparar True y 1 como iguales. El contrato debe distinguirlos.
6. **Refactorizar.** Pide «Extrae la gestión de descargas de main.tsx. Conserva MIME, nombre, manejo de errores y liberación de URL temporales». Compila antes y después. Abre un PDF y compara el contenido de un JSON. Comprueba que se conserva la navegación por teclado.
7. **Revisar seguridad.** Pide «Traza el recorrido de un archivo rechazado y revisa qué se persiste, muestra y registra. Limita la comprobación a fixtures locales». Verifica que la respuesta no refleje el documento y que la transacción quede vacía. Consulta [el modelo](threat-model.md) para delimitar lo que se protege.
8. **Gestionar una propuesta.** Pide «Redacta el cuerpo de una PR local con motivación, límites y comandos ejecutados, sin publicarla». Revisa compatibilidad, licencias y alcance de permisos. Distingue defectos bloqueantes de mejoras opcionales. No autorices el envío si hay datos privados.
9. **Preparar una versión.** Pide «Contrasta CHANGELOG, ROADMAP y DEVELOPMENT_STATUS con el código. Prepara una lista de comprobaciones pendientes sin crear etiquetas». Compara la instalación en limpio con los dos README, examina el inventario de dependencias y verifica el procedimiento de recuperación. Decide personalmente si se cumplen los [criterios de lanzamiento](release.md).

## Cómo evaluar el resultado

Explica en voz alta qué implica un resultado desconocido y por qué cambia el denominador de la puntuación. Comprueba que una regla modificada no reinterpreta el pasado. Un PDF legible no basta si su proyección ejecutiva contiene identificadores. Comprueba ambos formatos de datos además del diseño.

Para una corrección pide primero la hipótesis, el caso mínimo y el criterio de aceptación. Mantén el cambio pequeño. Si el agente propone borrar datos para arreglar una migración, conserva el almacén, reproduce con una copia sintética y exige un plan reversible. Si falta un entorno, registra qué quedó sin probar en lugar de extrapolar.
