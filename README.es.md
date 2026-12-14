<img src="frontend/public/mark.svg" width="56" alt="Símbolo de Auditweft">

# Auditweft

**¿Mejoró la configuración o dejamos de medirla?**

Auditweft permite revisar en local evidencias autorizadas de Active Directory, Windows y Linux. Cada hallazgo muestra el valor observado, la regla aplicada, el impacto posible y una medida de mitigación. Si falta un dato en la auditoría siguiente, la aplicación mantiene visible esa incertidumbre.

[English](README.md) · [Estado de las verificaciones](DEVELOPMENT_STATUS.md) · [Contrato de evidencias](docs/evidence.md) · [Guía de Codex](docs/codex.es.md)

**Versión de desarrollo sin publicar.** Pensada para una estación de confianza. Quedan pendientes la revisión de seguridad independiente, la validación de los colectores en entornos reales y parte de la matriz de despliegue. La interfaz y las reglas están en inglés.

![Panel real de Auditweft con ocho activos ficticios y ocho auditorías del laboratorio](docs/images/overview.png)

## Para quién sirve

Un administrador puede revisar configuraciones sin entregar credenciales del dominio a una aplicación. Un equipo pequeño puede distinguir regresiones, pérdidas de cobertura y cambios de criterio. Un profesor puede repetir las mismas prácticas con su clase. Aquí se explica la [comparación con otras herramientas](docs/research.md).

El catálogo incorpora 31 reglas declarativas en tres módulos. El inventario permite registrar equipos aún sin evaluar. El panel ofrece historial, búsqueda por equipo, departamento, dirección IP o control, filtros de severidad y seguimiento de medidas. Los informes técnicos y ejecutivos se exportan como PDF, HTML, JSON y CSV. Tras instalar las dependencias, puede funcionar sin servicios externos.

## Instalación rápida

Abre una terminal en la raíz del código descomprimido. Necesitas Python 3.13, [uv](https://docs.astral.sh/uv/getting-started/installation/) y [Node.js](https://nodejs.org/) 24 LTS o 26 con npm. La primera instalación descarga paquetes. Si tu sistema solo ofrece `python3`, úsalo en la primera línea.

```sh
python scripts/setup.py
uv run --no-sync python -m backend key
uv run --no-sync python -m backend start
```

El primer comando instala y compila. El segundo muestra la clave privada de administración. Cópiala en una terminal privada, sin grabaciones. El tercero inicia el servicio. Abre [127.0.0.1:8282](http://127.0.0.1:8282) y pega la clave. Para detenerlo pulsa Ctrl+C. Para volver a arrancar basta la última línea. Al recargar se pierde la sesión del navegador. La opción `key --viewer` muestra la clave de consulta, que también permite exportar todas las evidencias.

Los datos quedan en `.auditweft` dentro del directorio de trabajo. Configura `AUDITWEFT_HOME` en una carpeta privada fuera de sincronización antes de usar evidencias sensibles. Consulta la [guía de operación](docs/operations.md) para copias, rotación, Docker Compose y PostgreSQL. Queda pendiente comprobar estas dos alternativas en ejecución.

## Práctica guiada

1. En una instalación vacía pulsa **Load synthetic lab**. Si ya hay datos, encontrarás la opción en **Import evidence**.
2. En la auditoría de agosto abre WIN-007 en `files-01`. Examina la configuración de SMB y el alcance de la observación. Marca **Planned**. La puntuación se conserva.
3. Abre **Compare** y contrasta agosto con julio. Comprueba el cambio del umbral de bloqueo. Al comparar julio con junio verás una regresión.
4. En **Findings** selecciona **Unknown**. Comprueba qué dato de `edge-01` falta y por qué no cuenta como aprobado.
5. Exporta un PDF ejecutivo y un JSON técnico. El primero omite identificadores de activos y valores observados, pero conserva el nombre del entorno.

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

[Hoja de ruta](ROADMAP.md) · [Cómo crear reglas](docs/rules.md) · [Extensiones](docs/plugins.md) · [Divulgación responsable](SECURITY.md) · [Modelo de amenazas](docs/threat-model.md) · [Licencia MIT](LICENSE) · [Avisos de terceros](docs/notices.md)
