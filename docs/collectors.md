# Operator guide

Obtain explicit scope, system owner approval, permitted collection window and a private output location. Use an account with the least read access needed. No exporter accepts remote targets or credentials. Read the script before running it. Do not elevate just to remove an unknown result. Keep the scripts together with Common.ps1 and do not weaken the execution policy.

## Active Directory

Use Windows PowerShell with the RSAT ActiveDirectory module on an approved domain-joined machine. See [Microsoft's module reference](https://learn.microsoft.com/en-us/powershell/module/activedirectory/). The current logon context and current domain determine scope.

```powershell
.\collectors\Export-Directory.ps1 -Authorized -Scope branch -AssetId branch.example -OutputPath .\collected-directory.json
```

Reads default password and lockout settings. Aggregates enabled identities, approximate inactivity, non-expiring exceptions and direct Domain Admins membership. No account names or password material are exported. No nested-group expansion, individual attribution, effective fine-grained password policy or automatic domain-controller audit policy inference. See [contract notes](evidence.md) for the optional audit attestation and timestamp caveats. Use your existing authorized management console for identity-level verification.

## Windows

Use a supported 64-bit PowerShell host with the required Windows management modules on the actual workstation or server. This collector does not infer a Windows role.

```powershell
.\collectors\Export-Windows.ps1 -Authorized -Scope branch -AssetId files-01 -Kind server -OutputPath .\collected-windows.json
```

Reads the three firewall profiles, Defender status, most recent recorded hotfix age in days, built-in guest status, direct local administrators count, Remote Registry state, SMB1 server flag, Remote Desktop and NLA flags, EnableLUA, system drive BitLocker protection and Security event log size in MiB. Access restrictions, missing modules, passive antivirus, suspended drive protection, security policy overrides and service dependencies require operator interpretation. Hotfix age cannot establish update compliance.

## Linux

Run the standard-library collector with system Python 3.12 or later. Isolated mode reduces exposure to user-installed Python modules. Use the distribution interpreter if python3-apt is required. Collection does not refresh package indexes.

```sh
python3 -I collectors/linux.py --authorized --scope branch --asset edge-01 --kind server --out ./collected-linux.json
```

Observations cover account and sudoers file metadata, count of local extra UID 0 entries, simple SSH root login policy, UFW status, CUPS activity, cached upgrades via optional python3-apt, account expiry warning, journal directory and a kernel redirect flag. SSH Include, Match and ambiguous values yield unknown. No shadow file access. Journal path presence, UFW status and permissions are limited proxies. Check ACLs, forwarding, active firewall manager and actual package advisories separately.

## Before import

Inspect each JSON key and reject unexpected text. Treat asset names, IPs, roles and counts as sensitive. Use a protected transfer channel. Combine observations only when their scope and collection window match. Import from the UI or [HTTP API](api.md). Compare unknown controls first, then resolve one policy difference with the owner and collect a fresh measurement. The test suite checks mocked PowerShell interfaces and Linux parsing. Native deployments need supervised validation before reliance.
