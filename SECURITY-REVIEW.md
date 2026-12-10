# Security Review Findings

## Scope

Focused review of the login authentication path and the dummy bcrypt hash intended to reduce timing differences between unknown-email and wrong-password failures.

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | `services/authService.ts` | 22, 28-29 | The configured dummy value is not a valid bcrypt hash. For an unknown email, `bcrypt.compare` rejects it quickly instead of performing work comparable to the registered-user password check, leaving a timing difference that may reveal whether an email exists. Existing login tests assert response status but do not verify equivalent bcrypt work. | 9/10 |

## Recommended remediation

Configure a valid dummy bcrypt hash using the same work factor as stored password hashes. Add focused coverage confirming the unknown-user path performs a bcrypt comparison and that unknown-email and wrong-password responses remain indistinguishable.
