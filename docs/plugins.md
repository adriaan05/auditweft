# Extension boundaries

Two extension paths are supported. Both exchange data. There is no runtime code loader inside the service.

**Policy packs** add signals to an existing platform. Follow the [worked example](rules.md). A pack must be reviewed and installed by the operator. New fields become valid only after the rulebook passes and the service restarts. Keep an independent tests directory for your collector.

**External adapters** translate an authorized source export to [snapshot v1](evidence.md). Run adapters outside the web process. Map source semantics explicitly. For example, an endpoint agent's “disabled” can describe a passive provider or missing permissions. Map it to false only if the upstream source actually measured an inactive provider. Omit the observation otherwise. Never relay an arbitrary dictionary or run a command supplied in evidence.

Adapter review checklist

1. Document source version, local scope, necessary permissions, observation window and units. Include offline test fixtures with no actual identifiers.
2. Test an unsupported platform, partial access, empty result, unexpected type and an output path that already exists. No silent defaults.
3. Validate with Snapshot.model_validate and assess against a fresh load_rules result. Compare an earlier snapshot with missing evidence. Provide the expected output and explain the remediation.
4. For a fourth platform, extend Platform and asset-kind validation in backend/contracts.py and the platform labels and forms in frontend/src. Add a dedicated rule pack and complete both API and UI journeys. This change requires core review. It cannot be accomplished by an untrusted upload.
