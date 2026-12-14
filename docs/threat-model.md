# Threat model and release review

## Boundaries

Assume a trusted OS owner, local operator, installation, browser and policy pack. Treat imported JSON, site navigation from another origin, extension proposals and release inputs as untrusted. A compromised source can lie convincingly. No collector attestation is available. The process reads its own keys and database, never target credentials. An authorized reviewer can see every scope.

| Threat | Control and verification | Remaining exposure |
|---|---|---|
| Forged or replayed evidence | Strict typed schema, normalized SHA-256, unique timestamp per scope and lab flag, atomic import. Tests cover duplicates and missing facts. | Digest is not a signature. A malicious submitter can invent new observations. Verify collection out of band. |
| Parser ambiguity and resource consumption | 1 MiB streamed and declared body checks, no compression or archives, reject nested duplicate keys, 100 assets, 200 rules, 1,500-control technical print limit. | Repeated valid exports or slow local clients can consume resources. Only modest trusted workloads are in scope. |
| Web injection and unwanted actions | React text rendering, escaped print content, quoted CSV with formula guard, SQLAlchemy parameters, no dynamic expressions or shell input, no remote assets. | A compromised pack can mislead readers or link to a hostile website. Review links. Import spreadsheet data as text. |
| Cross-origin requests, rebinding and unauthorized triage | Loopback host allowlist, non-ambient Bearer keys, no CORS, JSON writes only, cross-site write rejection, strict CSP, no frame embedding, no persistent browser token. Test viewer writes, host and headers. | Malicious browser extensions, OS users with file access and copied keys bypass the intended boundary. No TLS for loopback. |
| Confidentiality loss | Aggregate-only collector outputs, no raw request echo in validation errors, access logging disabled, no-store headers, executive projection. | Local database, keys, exports, crash dumps and backups are sensitive. OS disk encryption and private ACLs required. File labels can still contain sensitive text. |
| Lost updates and false closure | Atomic triage plus unique revision, frozen definitions, explicit coverage transitions and regression tests. | Shared roles cannot establish who acted. Workflow notes are per snapshot. No external append-only ledger. |
| Build compromise | uv and npm locks, ignored npm lifecycle scripts, SHA-pinned actions and base images, least-privilege CI, dependency checks and reviewed code. | A lockfile preserves malicious code too. Review provenance, transitive changes and build environment before release. |

See the [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) and [file handling checklist](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). These are design references, not an external assessment.

## Deliberate exceptions

Bandit B104 applies to the Docker-only listener. The CLI requires both a POSIX image marker and a container flag. The Compose host-side port is loopback-only. A native test checks the default and rejects the flag alone. B404 and B603 apply to Linux status queries. Only fixed absolute binaries and arguments from reviewed source run, with no shell, a controlled environment and an eight-second timeout. The collector does not accept a command string.

## Publication decision

Hold public release until the [release checklist](release.md) has evidence for real collectors, deployment variants, independent review, security contact and project ownership. Run high-volume rendering and concurrency exercises before raising limits. Do not expose this service as an internet-facing or multi-tenant endpoint.
