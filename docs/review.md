# Experimental alpha review

This is a self-review of a local development build. An independent reviewer has not signed off.

| Priority | Finding | Disposition |
|---|---|---|
| Before field use | Native AD, Windows and Linux source visibility and effective settings are unconfirmed. Silent directory filtering can bias aggregates. | Compare a delegated run with independently reviewed reference values and document limits before relying on real results. |
| Before distribution | Private reporting and maintainer contact remain unverified. | Require owner setup and a private reporting test. No invented contact. |
| Block advertised deployment support | Hosted CI covers Ubuntu and Windows tests, Compose startup and a PostgreSQL transaction. | Complete lifecycle and recovery checks on each supported deployment before advertising support. |
| Restrict deployment | Shared permanent role keys and unencrypted state. | Loopback, separate OS accounts and disk encryption. Require stronger identity and retention controls for shared hosting. |
| Restrict interpretation | Scoring can rise when coverage drops or policies change. Rule weights are judgment calls. | Display measured denominator and score terms, preserve historical definitions, separate rule and coverage changes. Review correlated controls before adoption. |
| Restrict scale | Snapshot catalog and report rendering use in-process memory. | Bounded inputs and print limit. Benchmark repeat downloads, long histories and large triage logs before expanding limits. |
| Corrected in this iteration | Unbounded integer IDs, unexpected mobile row truncation, ambiguous zero-point arrow, raw executive workflow objects and forced server cleanup. | Added validation and regression checks, responsive rows and gracefully closed the disposable service. |

## Additional review questions

Can the reader independently reconstruct a failure using the supplied values and rule? Can they explain why an unknown did not close it? Does a viewer understand that export access covers the full inventory? Can a contributor add a rule without changing Python? Can an instructor run a second exercise without wiping anyone's records?

**Decision.** Suitable for local evaluation with synthetic examples. Source sharing is limited in purpose to experimental evaluation and feedback. Keep tagged distribution pending the [release checks](release.md).
