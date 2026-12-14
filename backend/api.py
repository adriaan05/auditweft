"""Same-origin HTTP boundary. No cookies, file uploads, external calls or dynamic code."""

import secrets
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Annotated

import sqlalchemy as sa
from fastapi import FastAPI, HTTPException, Path, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import storage as store
from .config import Settings
from .contracts import MAX_BYTES, Asset, Slug, Snapshot, Triage, decode
from .engine import ROOT, Document, compare, load_rules
from .reports import MIME, Audience, Format, render

AuditId = Annotated[int, Path(ge=1, le=2147483647)]


def problem(status: int, message: str) -> JSONResponse:
    return JSONResponse({"detail": message}, status_code=status)


async def guard(request: Request, settings: Settings) -> Response | None:
    if not request.scope["path"].startswith("/api/"):
        return None
    auth = request.headers.get("authorization", "")
    if not auth.isascii():
        return problem(401, "Invalid access key")
    if secrets.compare_digest(auth, "Bearer " + settings.admin):
        request.state.role = "admin"
    elif secrets.compare_digest(auth, "Bearer " + settings.viewer):
        request.state.role = "viewer"
    else:
        return problem(401, "Check your local access key")
    if request.method in {"POST", "PATCH"}:
        if request.state.role != "admin":
            return problem(403, "Administrator access required")
        if (
            request.headers.get("content-type", "").split(";")[0].strip() != "application/json"
            or "content-encoding" in request.headers
        ):
            return problem(415, "Send uncompressed application/json")
        size = request.headers.get("content-length", "0")
        if len(size) > 9 or not size.isascii() or not size.isdecimal() or int(size) > MAX_BYTES:
            return problem(413, "Maximum document size is 1 MiB")
        data = bytearray()
        async for part in request.stream():
            if len(data) + len(part) > MAX_BYTES:
                return problem(413, "Maximum document size is 1 MiB")
            data.extend(part)
        try:
            request.state.payload = decode(bytes(data))
        except ValueError:
            return problem(422, "Expected a single UTF-8 JSON object with unique keys")
    return None


def create_app(settings: Settings) -> FastAPI:
    """Open one local review store and freeze the validated rule catalog for this process."""
    engine = store.connect(settings.url)
    rules = load_rules()

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        engine.dispose()

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

    @app.middleware("http")
    async def secure(
        req: Request, next_handler: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        if req.headers.get("sec-fetch-site") == "cross-site" and req.method != "GET":
            return problem(403, "Use the local application")
        response = await guard(req, settings)
        if response is None:
            response = await next_handler(req)
        response.headers.update(
            {
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "no-referrer",
                "X-Frame-Options": "DENY",
                "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
                "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
            }
        )
        return response

    @app.exception_handler(ValidationError)
    @app.exception_handler(RequestValidationError)
    async def invalid(_: Request, exc: ValidationError | RequestValidationError) -> JSONResponse:
        first = exc.errors()[0]
        safe_names = {
            "scope",
            "schema_version",
            "lab",
            "captured_at",
            "assets",
            "id",
            "platform",
            "kind",
            "os",
            "ip",
            "services",
            "facts",
            "criticality",
            "department",
            "revision",
            "status",
            "audience",
            "fmt",
            "key",
        }
        path = ".".join(
            str(item)
            for item in first.get("loc", ())
            if item in safe_names or isinstance(item, int)
        )
        hints = {
            "missing": "Missing required field",
            "extra_forbidden": "Unexpected field",
            "string_pattern_mismatch": "Unsupported characters or length",
            "int_type": "Expected an integer",
            "bool_type": "Expected true or false",
            "literal_error": "Unsupported option",
        }
        message = hints.get(first.get("type", ""), "Invalid value, type or range")
        return problem(422, f"{message} in {path or 'document'}. See docs/evidence.md.")

    @app.exception_handler(ValueError)
    async def bad_value(_: Request, exc: ValueError) -> JSONResponse:
        return problem(422, "Check evidence names, scalar types, installed packs and audit order.")

    @app.exception_handler(LookupError)
    async def missing(_: Request, exc: LookupError) -> JSONResponse:
        return problem(404, "Unknown audit or finding")

    @app.exception_handler(store.Conflict)
    @app.exception_handler(sa.exc.IntegrityError)
    async def stale(_: Request, exc: Exception) -> JSONResponse:
        return problem(
            409, "Already recorded or stale revision. Refresh and check the timestamp or asset ID."
        )

    @app.get("/api/catalog")
    def catalog(request: Request) -> Document:
        with engine.connect() as db:
            return {"role": request.state.role, "rules": len(rules), **store.catalog(db)}

    @app.post("/api/audits", status_code=201)
    def create(request: Request) -> Document:
        snapshot = Snapshot.model_validate(request.state.payload)
        with engine.begin() as db:
            return {"id": store.save(db, snapshot, rules)}

    @app.post("/api/lab", status_code=201)
    def load_lab() -> Document:
        samples = sorted((ROOT / "examples/lab").glob("*.json"))
        with engine.begin() as db:
            ids = []
            for sample in samples:
                snapshot = Snapshot.model_validate(decode(sample.read_bytes()))
                if not snapshot.lab:
                    raise ValueError("Not a lab fixture")
                ids.append(store.save(db, snapshot, rules))
            if not ids:
                raise HTTPException(404, "No lab pack installed")
            return {"id": ids[-1]}

    @app.post("/api/inventory/{scope}", status_code=201)
    def register(request: Request, scope: Slug) -> Document:
        profile = Asset.model_validate(request.state.payload)
        with engine.begin() as db:
            store.register(db, scope, profile)
        return profile.model_dump()

    @app.get("/api/audits/{key}")
    def audit(key: AuditId) -> Document:
        with engine.connect() as db:
            return store.detail(db, key)

    @app.get("/api/compare/{older}/{newer}")
    def diff(older: AuditId, newer: AuditId) -> Document:
        with engine.connect() as db:
            return compare(store.detail(db, older), store.detail(db, newer))

    @app.patch("/api/audits/{key}/{asset}/{rule}")
    def change(request: Request, key: AuditId, asset: str, rule: str) -> Document:
        update = Triage.model_validate(request.state.payload)
        with engine.begin() as db:
            store.triage(db, key, asset, rule, update)
        return {"revision": update.revision + 1}

    @app.get("/api/reports/{key}/{audience}/{fmt}")
    def export(request: Request, key: AuditId, audience: Audience, fmt: Format) -> Response:
        with engine.connect() as db:
            doc = store.detail(db, key)
        if fmt in ("pdf", "html") and len(doc["results"]) > 1500 and audience == "technical":
            raise HTTPException(413, "For more than 1500 controls use CSV or JSON")
        content = render(doc, audience, fmt)
        with engine.begin() as db:
            store.record(db, "export", f"{key}/{audience}/{fmt}", request.state.role)
        return Response(
            content,
            media_type=MIME[fmt],
            headers={
                "Content-Disposition": f'attachment; filename="auditweft-{key}-{audience}.{fmt}"'
            },
        )

    @app.get("/api/activity")
    def events(request: Request) -> list[Document]:
        if request.state.role != "admin":
            raise HTTPException(403, "Administrator access required")
        with engine.connect() as db:
            return [
                dict(row)
                for row in db.execute(
                    sa.select(store.activity).order_by(store.activity.c.id.desc()).limit(200)
                ).mappings()
            ]

    dist = ROOT / "frontend/dist"
    if (dist / "index.html").is_file():

        @app.get("/")
        def index() -> FileResponse:
            return FileResponse(dist / "index.html")

        app.mount("/assets", StaticFiles(directory=dist / "assets"))

        @app.get("/mark.svg")
        def mark() -> FileResponse:
            return FileResponse(dist / "mark.svg")

    return app
