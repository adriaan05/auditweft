# Local HTTP contract

The native service listens on http://127.0.0.1:8282. All /api/ routes require Authorization with a Bearer role key. Send application/json on writes. No cookies, multipart, compressed uploads, CORS or public API documentation endpoint. Use the interactive terminal to obtain keys. Never place secrets in a URL.

| Method and path | Access | Meaning |
|---|---|---|
| GET /api/catalog | Both | Role, installed rule count, summaries newest first and local registry |
| POST /api/audits | Admin | [Snapshot v1](evidence.md). Returns 201 and an integer id |
| POST /api/lab | Admin | Empty JSON object. Imports the supplied lab in one transaction |
| GET /api/audits/{id} | Both | Snapshot, digest, frozen book, summary, results and remediation events |
| POST /api/inventory/{scope} | Admin | Single asset profile without facts. Registration is independent from measured history |
| PATCH /api/audits/{id}/{asset}/{rule} | Admin | JSON with status and current revision. First revision is 0 |
| GET /api/compare/{older}/{newer} | Both | Same scope and lab flag, strictly increasing capture time |
| GET /api/reports/{id}/{audience}/{format} | Both | technical or executive, pdf/html/csv/json. Returns a downloadable attachment |
| GET /api/activity | Admin | Most recent 200 administrative and export records |

Allowed states are open, planned, in_progress, accepted and retest. They describe the response to an observed failure in that audit. A status never changes a measurement. A failure followed by a pass is resolved. A pass followed by a failure is a regression. Failures on both sides persist. A failure with no prior comparable result is new. Any lost measurement is a coverage change. A changed definition takes precedence. Unchanged successful results are omitted. Configuration differences include metadata.

## Local import without a browser

Run from the root with the service running in another terminal. Use only a temporary lab key on shared teaching machines.

```python
import getpass
import json
from pathlib import Path
from urllib.request import Request, urlopen

headers = {"Authorization": "Bearer " + getpass.getpass("Local admin key "),
           "Content-Type": "application/json"}
request = Request("http://127.0.0.1:8282/api/audits",
                  data=Path("examples/directory.json").read_bytes(),
                  headers=headers, method="POST")
with urlopen(request, timeout=10) as response:
    print(json.load(response)["id"])
```

Expect 401 for a wrong key, 403 for a disallowed operation, 404 for missing records, 409 for conflicting revisions or duplicates, 413 for a size limit, 415 for unsupported encoding and 422 for invalid input or comparison order. Refresh before retrying a stale write. Error bodies deliberately avoid reflecting rejected values.
