# Dependency Security Audit

## 1. Purpose

This document describes the dependency security auditing policy for the PhoneShop project.

The purpose is to identify known vulnerabilities in project dependencies and prevent dependencies with high-risk vulnerabilities from passing the CI pipeline.

## 2. Audit Tool

The project uses `npm audit` to check dependencies against known security advisories provided through the npm registry.

The audit uses the committed `package-lock.json` to identify the dependency versions being evaluated.

Command:

```bash
npm audit --audit-level=high
```

No automatic dependency upgrades are performed during the audit process.

## 3. Severity Policy

The CI pipeline applies the following severity threshold:

| Severity | CI behavior | Required action |
|---|---|---|
| Critical | Fail | Must be investigated and addressed |
| High | Fail | Must be investigated and addressed |
| Moderate | Pass | Must be reviewed and triaged |
| Low | Pass | Should be monitored and reviewed |

A successful audit does not necessarily mean that the project has zero vulnerabilities. It means no vulnerabilities at or above the configured severity threshold were detected.

## 4. Advisory Review and Remediation

When an audit identifies vulnerabilities:

1. Review the advisory details and affected package versions.
2. Determine whether the vulnerable package is a direct or transitive dependency.
3. Assess the potential impact on the application.
4. Identify a compatible patched version.
5. Update the dependency when an appropriate fix is available.
6. Run the test suite to verify that the update does not introduce regressions.

Dependency updates must be reviewed and committed separately. The audit step itself must not modify dependencies or the lockfile.

## 5. Exceptions

If a High or Critical vulnerability cannot be immediately fixed:

- Document the affected package and advisory URL.
- Explain why an immediate upgrade is not feasible.
- Record the risk assessment and mitigation measures.
- Assign an owner and a target date for reassessment.
- Require explicit approval before allowing any exception to the security gate.

Exceptions must be tracked and periodically reviewed. They must not silently bypass the CI audit.

## 6. CI Integration

The dependency audit runs automatically in GitHub Actions on pull requests targeting the `main` branch.

The audit command is:

```bash
npm audit --audit-level=high
```

The CI step fails when High or Critical vulnerabilities are detected.

Lower-severity findings are reported in the audit output and must be reviewed according to the severity policy.

## 7. Security Considerations

- Use `npm ci` to install dependencies from the committed lockfile.
- Do not use `npm audit fix` or `npm audit fix --force` as part of the audit step.
- Do not print credentials, authentication tokens, or sensitive environment variables in CI logs.
- Keep dependencies and their security advisories under regular review.