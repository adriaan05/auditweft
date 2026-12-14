# Responsible field feedback

Do not distribute a candidate until the [release gates](release.md) are met. These are outreach drafts, not published announcements. Check local community rules and obtain permission before sharing a project link.

## Pilot sequence

1. Ask a small group of system administrators or MSP engineers who already review configurations for permission to conduct a lab walkthrough. Give each a clean archive and ask them to decide whether July's regression was resolved in August. Observe where installation stalls and which words suggest a confirmed compromise.
2. Offer a vocational training session to ASIR or cybersecurity teachers, university Linux user groups and student free software clubs. Use fictional data only. Ask instructors to reproduce the exercise on a second machine and identify ambiguous scoring.
3. Approach a local [OWASP chapter](https://owasp.org/chapters/) about a defensive review workshop. Ask for feedback on threat boundaries. Look for an appropriate academic list in [RedIRIS](https://www.rediris.es/list/) and read its posting charter before contacting anyone.
4. After reliable installation evidence, consider a single technical write-up in a suitable sysadmin, self-hosting or open-source forum, such as [r/selfhosted](https://www.reddit.com/r/selfhosted/) or [Show HN](https://news.ycombinator.com/showhn.html). Disclose the maintainer role. Respect promotion restrictions. Do not cross-post identical announcements.
5. Check eligibility for [awesome-selfhosted](https://github.com/awesome-selfhosted/awesome-selfhosted) and the [Free Software Directory](https://directory.fsf.org/) only once the project meets their submission standards. No listings or endorsements are assumed.

## Draft technical post

> I maintain Auditweft, a local configuration review tool. I wanted to know whether a passing dashboard was actually measuring the same controls as last month. Its synthetic lab lets you remove a value, change a rule and compare snapshots without connecting to a domain. I would welcome a reproducible case where the comparison gives a misleading answer. Please share only synthetic examples and use the private security channel for sensitive findings.

Add the verified public repository and tested installation matrix at posting time. Omit unverified support claims.

## Propuesta para docentes

> Propongo una práctica de auditoría defensiva con datos ficticios. El alumnado comparará dos mediciones, distinguirá una regresión de una pérdida de cobertura y redactará una medida que pueda verificarse. La actividad no requiere credenciales de dominio. Me interesa saber qué parte del informe induce a interpretar mal el riesgo.

## Technical exercise

Use two copies of examples/directory.json in a disposable store. Keep lab true, use a unique training scope for both and advance the second timestamp by one day. Remove min_length in the second document. AD-001 must change coverage and must never appear as resolved. In a third dated snapshot restore min_length as 16. Compare the first and third directly. Ask why the same result cannot be inferred from the second snapshot alone.

## Learn without tracking users

Collect consented notes on installation completion, misinterpreted results, unclear permissions, false positives, useful changes and repeat use. Record the platform and release tested. Ask for the smallest synthetic reproduction. Never collect live evidence, domain names, IPs or identifiers. Publish an anonymized summary only with permission. Treat GitHub traffic, reported deployments, independent contributors and release downloads as different signals. Do not equate downloads with installations. No telemetry, purchased stars, engagement exchanges or automated outreach.
