FROM node:26-bookworm-slim@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci --ignore-scripts --no-audit
COPY frontend/index.html frontend/tsconfig.json ./
COPY frontend/public/ public/
COPY frontend/src/ src/
RUN npm run build

FROM ghcr.io/astral-sh/uv:0.14.0@sha256:63f073253f2826c7776cfd6072c08003422c4ada0ed87c7edc734ad2358f2c7f AS uv
FROM python:3.14-slim-bookworm@sha256:b295aff0442bf828c71e01c8e6f4eab2076635fd84acc31099132efda6baffb7
COPY --from=uv /uv /usr/local/bin/uv
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 AUDITWEFT_HOME=/state AUDITWEFT_CONTAINER=1
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --extra postgres --no-cache && touch /app/.auditweft-container && useradd --uid 10001 --no-create-home review && install -d -o review -m 0700 /state
COPY backend/ backend/
COPY rules/ rules/
COPY examples/lab/ examples/lab/
COPY --from=ui /ui/dist/ frontend/dist/
USER 10001
ENTRYPOINT ["/app/.venv/bin/python", "-m", "backend"]
CMD ["start"]
