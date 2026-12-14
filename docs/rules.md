# Contribute a control

Each JSON file below rules/ holds one object with a rules array. Review installed files as trusted policy. They are read on startup and cannot be uploaded over HTTP. The engine allows 1–200 rules, unique IDs and one consistent type per platform and observation. A rule has one check and an optional when on a distinct fact. Use eq for booleans. Integers also accept lte and gte. No dynamic expressions, scripts or regular expressions run against evidence.

## Exercise with a stricter directory baseline

Copy the following complete pack to rules/local.json on a development branch. This exercise deliberately adds weight for a fact already used by AD-001. Choose one organizational threshold before a real evaluation to avoid double counting.

```json
{
  "rules": [
    {
      "id": "LOCAL-001",
      "version": "1.0.0",
      "platform": "ad",
      "category": "Authentication",
      "title": "Directory length below the classroom review floor",
      "severity": "high",
      "description": "Compare the default minimum with the classroom threshold of sixteen.",
      "check": {
        "fact": "min_length",
        "op": "gte",
        "value": 16
      },
      "explanation": "This is a configurable review threshold. Fine-grained policies and other authentication factors can change effective protection.",
      "impact": "Short passwords can be easier to guess.",
      "recommendation": "Review effective policies and application limits. Pilot longer passphrases with affected teams, then check the resultant policy.",
      "references": [
        "https://learn.microsoft.com/en-us/windows/security/threat-protection/security-policy-settings/minimum-password-length"
      ],
      "mappings": [
        "NIST CSF 2.0 PR.AA-03"
      ],
      "tests": [
        {
          "facts": {
            "min_length": 16
          },
          "expected": "pass"
        },
        {
          "facts": {
            "min_length": 15
          },
          "expected": "fail"
        },
        {
          "facts": {},
          "expected": "unknown"
        }
      ]
    }
  ]
}
```

Run `uv run --no-sync python -m backend.engine`, restart the service and import a fresh snapshot in a disposable store. Search LOCAL-001 in Findings. The same contract accepts new observations referenced by an installed rule. A new string field will be rejected. Use counts and booleans to minimize data. Remove the exercise file on your branch when finished.

With a predicate such as `"when":{"fact":"rdp_enabled","op":"eq","value":true}`, missing applicability evidence gives unknown, explicit false gives na, and true defers to the check. Include a test for all four outcomes and for a missing predicate with the main observation present. Validate both equality boundaries for numbers. Tests are executed at startup and by pytest. A conflicting duplicate, an unsafe URL scheme or a wrong test result prevents startup.

## Review standard

1. State the observed signal, units and collector limitations. A threshold chosen locally must be identified as such.
2. Describe plausible impact without claiming exploitation. Include a verification step and a mitigation that considers service disruption.
3. Link a direct official HTTPS reference. Recheck its relevance and publication date. Mappings are analyst-selected context. PR.AA-05 concerns access policy, PR.PS-01 configuration, PR.PS-02 software maintenance and PR.PS-04 logging. See the [NIST CSF 2.0 core](https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf). [ATT&CK T1078](https://attack.mitre.org/techniques/T1078/) explains why stale valid identities deserve attention. A count alone cannot show technique use.
4. Keep IDs stable. Increment the semantic version on edits. A change to any saved definition, including reference text, yields rule_changed even if the ID is unchanged. Test-only changes are excluded from that digest. Existing stored reports retain old definitions.
5. Check combined weights and correlated rules. Document false positives, exceptions and any new fact type. Review platform-wide counts in the lab before proposing a default change.
