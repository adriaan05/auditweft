<img src="frontend/public/mark.svg" width="56" alt="Símbolo de Auditweft">

# Auditweft

[![Pruebas de main](https://github.com/adriaan05/auditweft/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/adriaan05/auditweft/actions/workflows/checks.yml) [![Licencia MIT](docs/images/license-mit.svg)](LICENSE)

**Audita Active Directory, Windows y Linux en local.** Importa un archivo JSON, revisa qué valor provocó cada hallazgo y compara auditorías sin entregar credenciales del dominio a la aplicación.

[English](README.md) · [Instalación](#instalación-rápida) · [Probar el laboratorio](#práctica-guiada) · [Crear una regla](docs/rules.md) · [Verificaciones](DEVELOPMENT_STATUS.md)

**Alfa experimental · 0.1.0-alpha.1.** Solo para evaluación local con datos sintéticos en un equipo de confianza. Evita usar datos de producción. Pulsa **ES** al entrar o en la barra superior para usar la interfaz en español. El navegador recuerda el idioma. Los textos técnicos de las reglas, algunos errores y los informes exportados siguen en inglés. Quedan pendientes la revisión de seguridad independiente y la validación de los colectores en entornos reales. [Consulta las limitaciones](docs/review.md) antes de probarla.

![Panel real de Auditweft con ocho activos ficticios y ocho auditorías del laboratorio](docs/images/overview-es.png)

## ¿Se corrigió el problema o faltan datos?

En el [laboratorio Harbor](#práctica-guiada), el control de bloqueo de cuentas `AD-003` permite seguir un cambio en `harbor.example`.

| Auditoría | Umbral | Resultado | Interpretación |
| --- | ---: | --- | --- |
| Junio | 5 | Cumple | El umbral cumple la regla. |
| Julio | 0 | Incumple | El valor cero desactiva el bloqueo según esta política. |
| Agosto | 5 | Cumple | Una nueva medición confirma la corrección. |

En agosto, `edge-01` carece del dato que necesita `LIN-010`. El resultado es **Sin evaluar**. El motor evaluó **81 de 82** controles aplicables. La puntuación de **84/100** procede de los 280 puntos obtenidos sobre 334 posibles. Marcar una tarea como planificada no modifica la puntuación.

## Para quién sirve

Un administrador puede revisar configuraciones sin entregar credenciales del dominio a una aplicación. Un equipo pequeño puede distinguir regresiones, pérdidas de cobertura y cambios de criterio. Un profesor puede repetir las mismas prácticas con su clase. Aquí se explica la [comparación con otras herramientas](docs/research.md).

El catálogo incorpora 31 reglas declarativas en tres módulos. El inventario permite registrar equipos aún sin evaluar. El panel ofrece historial, búsqueda por equipo, departamento, dirección IP o control, filtros de severidad y seguimiento de medidas. Los informes técnicos y ejecutivos se exportan como PDF, HTML, JSON y CSV. Tras instalar las dependencias, puede funcionar sin servicios externos.

## Instalación rápida

Necesitas Python 3.13, [uv](https://docs.astral.sh/uv/getting-started/installation/) y [Node.js](https://nodejs.org/) 24 o 26 con npm. La instalación inicial requiere conexión a Internet.

1. En GitHub, pulsa **Code → Download ZIP** y extrae el archivo.
2. Abre PowerShell de 64 bits en Windows o una terminal en Linux en la carpeta que contiene `pyproject.toml`.
3. Ejecuta las líneas de una en una. Si solo tienes `python3`, úsalo en la primera línea. **La segunda muestra tu clave de administración.** Cópiala en privado antes de iniciar el servicio. Evita compartir capturas de esa terminal.

```sh
python scripts/setup.py
uv run --no-sync python -m backend key
uv run --no-sync python -m backend start
```

Abre [Auditweft en este equipo](http://127.0.0.1:8282) y pega la clave. Pulsa Ctrl+C para detener el servicio y repite la última línea para volver a iniciarlo. Al recargar la página tendrás que introducir la clave de nuevo. La clave de consulta (`key --viewer`) permite leer y **exportar todas** las evidencias.

Los datos se guardan en `.auditweft`. Antes de importar datos sensibles, configura `AUDITWEFT_HOME` en una carpeta privada sin sincronización. Consulta la [guía de operación](docs/operations.md) para copias, rotación, Docker Compose y PostgreSQL.

## Práctica guiada

1. En una instalación vacía pulsa **Cargar laboratorio**. Si ya hay datos, encontrarás la opción en **Importar evidencia**.
2. En la auditoría de agosto abre WIN-007 en `files-01`. Examina la configuración de SMB y el alcance de la observación. Marca **Planificado**. La puntuación se conserva.
3. Abre **Comparar** y contrasta agosto con julio. Comprueba el cambio del umbral de bloqueo. Al comparar julio con junio verás una regresión.
4. Pulsa **1 sin evaluar** en el resumen. Comprueba qué dato de `edge-01` falta y por qué no cuenta como aprobado.
5. En **Inventario**, abre `files-01` y consulta julio en **Historial del activo**. Vuelve a agosto y abre **Informes**.
6. Despliega las dos vistas previas. Exporta un PDF ejecutivo y un JSON técnico. El primero omite identificadores de activos y valores observados, pero conserva el nombre del entorno.
7. Como administrador, abre **Actividad** y filtra por **Exportación**. Pulsa el número de auditoría para volver al resumen. El registro reúne los últimos 200 eventos de todos los espacios.

![Comparación en modo claro](docs/images/compare.png)

También puedes importar [este ejemplo independiente](examples/directory.json). Deben aparecer AD-001 y AD-005 como hallazgos altos. Consulta las [instrucciones de recopilación](docs/collectors.md) antes de utilizar un entorno autorizado.

## Instalación manual

```sh
uv sync --locked --no-dev
npm --prefix frontend ci --ignore-scripts --no-audit
npm --prefix frontend run build
uv run --no-sync python -m backend validate
uv run --no-sync python -m backend key
uv run --no-sync python -m backend start
```

Para contribuir ejecuta `python scripts/setup.py --dev --postgres` y sigue la [guía de pruebas](CONTRIBUTING.md).

## Arquitectura y puntuación

Los colectores generan JSON. FastAPI y Pydantic validan los datos. El motor conserva las reglas aplicadas junto a la instantánea mediante SQLAlchemy y SQLite. React consume la misma API local. La [arquitectura](ARCHITECTURE.md) explica por qué se separan la observación, la evaluación y el seguimiento.

La puntuación es el porcentaje redondeado del peso superado sobre el evaluado. Los pesos son 10 para crítico, 6 para alto, 3 para medio, 1 para bajo y 0 para informativo. Una regla puede quedar superada, fallida, sin evidencia suficiente o fuera de ámbito. Las dos últimas no puntúan. Sin peso evaluado no hay puntuación. Revisa siempre la cobertura.

## Preguntas y límites

**¿Modifica mis equipos?** Los colectores consultan la configuración y escriben un archivo nuevo. El servidor carece de funciones de ejecución remota.

**¿Un fallo demuestra una vulnerabilidad?** Indica una diferencia con la política de revisión. Contrasta los controles compensatorios y la configuración efectiva. La herramienta no certifica el cumplimiento de normas.

**¿Puedo separar clientes?** Cada clave cubre toda la instalación. Usa instancias y directorios privados separados. No hay aislamiento entre clientes, SSO, caducidad automática de evidencias ni cifrado propio en reposo.

**¿Qué tamaño admite?** Cada instantánea admite hasta 100 activos y 1 MiB. Los informes técnicos HTML y PDF admiten 1.500 resultados. Para más utiliza JSON o CSV. No hay planificación de auditorías, resolución completa de grupos anidados, firma de origen o migraciones automáticas.

## Guías del proyecto

[Guía de Codex](docs/codex.es.md) · [Contrato de evidencias](docs/evidence.md) · [Hoja de ruta](ROADMAP.md) · [Cómo crear reglas](docs/rules.md) · [Extensiones](docs/plugins.md) · [Divulgación responsable](SECURITY.md) · [Modelo de amenazas](docs/threat-model.md) · [Licencia MIT](LICENSE) · [Avisos de terceros](docs/notices.md)
