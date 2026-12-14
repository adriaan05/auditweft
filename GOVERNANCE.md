# Decision process

The repository owner is accountable for the first publication, release credentials, private vulnerability intake and branch protections. No additional maintainer appointments are asserted. See [maintainer responsibilities](MAINTAINERS.md).

Routine changes require an understandable user case, reviewable diff and passing applicable checks. A policy change must document what observable fact changed and whether historical comparisons will become incomparable. Propose contract, licensing and trust-boundary changes in a design discussion before implementation. Record accepted trade-offs in ARCHITECTURE.md with a migration and rollback plan.

Reviewers should disclose conflicting interests and abstain where necessary. Resolve disagreements by testing both proposals against the same fixture and documenting the decision. For unresolved security or irreversible data risks, defer the change. The owner makes a documented final decision after hearing objections.

Offer maintainership on the basis of sustained review quality, constructive collaboration and willingness to handle confidential reports. Obtain consent, require account protection, grant the smallest necessary permissions and periodically remove unused access. A departing maintainer hands over open reviews and private reports through an approved channel. Rotate shared release credentials if any were accessible.
