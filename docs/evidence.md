# Evidence contract v1

Use [the directory example](../examples/directory.json) as a starting point. Keep lab true for exercises. For real data use lab false and a separate scope. Files are uncompressed UTF-8 JSON objects up to 1 MiB. Duplicate keys, non-finite numbers, unknown fields, wrong scalar types and out-of-range values are rejected. Send a body directly to POST /api/audits with application/json and a Bearer admin key. Never send keys in a URL.

* schema_version is integer 1. scope and asset id are stable lowercase identifiers (letters, digits, dot, underscore and hyphen, initial alphanumeric, up to 63). One timestamp per scope and lab flag. captured_at uses ISO 8601 with an offset and T separator. Server normalizes to UTC. Maximum clock lead is five minutes.
* assets contains 1–100 distinct IDs. Each requires platform, kind, os, facts and id. Use ad with directory or windows/linux with workstation/server. Optional ip accepts an IPv4 or IPv6 address. Optional department, services (up to 24 labels) and criticality (standard, important, essential) describe business context. Labels use Latin letters, digits and simple punctuation. Start with a letter or digit and stay within 80 characters.
* facts is a map of up to 128 known names for the platform. Only strict booleans and nonnegative 32-bit signed integers are accepted. Omit measurements that were unavailable. Do not send null, arbitrary command output, usernames, ticket text, credentials, hashes or personal data. Descriptive fields are not a secret scanner.
* For a multi-asset review, combine assets from the same authorized observation window into one snapshot. Record that window locally and use its end for captured_at. Only compare like scopes and inspect changes in coverage. Asset metadata in the snapshot overrides a matching manual registration for that view. Registrations do not create audit results.
* Rule inputs are listed in each pack under check.fact and when.fact. The directory exporter reads the default policy, enabled-user aggregates and direct Domain Admins membership. Login timestamps can lag. account_audit is an optional manual attestation for account management success auditing across in-scope domain controllers. Omit if unsure. Directory-wide counts depend on visibility. Filtered results may look complete to a restricted reader.
* Export files to a private, non-synchronized directory outside the checkout. The collectors decline to overwrite files. Verify and transfer via a trusted channel. There is no source signature. The digest covers normalized submitted data including defaults, sorted assets and normalized time, not the original file bytes.

Run the directory exporter only on an approved domain-joined Windows system with RSAT ActiveDirectory installed. Use a delegated read account. The command operates on the current domain and takes no administrator password.

```powershell
.\collectors\Export-Directory.ps1 -Authorized -Scope branch -AssetId branch.example -OutputPath .\collected-directory.json
```

Sign in locally, select Import evidence and inspect unknown controls first. A duplicate timestamp is a conflict, not an update. Resolve differences at the source. Never edit a timestamp to make an older measurement appear new.
