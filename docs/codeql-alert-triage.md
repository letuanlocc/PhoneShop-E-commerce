# CodeQL alert triage

Review findings under **Security → Code scanning** in the repository. Treat each alert as a lead to investigate, not as a confirmed vulnerability.

## Review an alert

1. Open the alert and inspect its rule, severity, affected code, and data-flow path.
2. Verify whether an attacker can control the source and reach the reported operation in this application. Check the relevant validation, authorization, and framework behavior.
3. Categorize the result as a confirmed vulnerability, a false positive, or an accepted risk.
4. For a confirmed vulnerability, create or update a remediation issue with the impact, affected code, and a safe reproduction summary. Do not include credentials, personal data, or other sensitive values. Add regression coverage with the fix.

## Record a false positive

Dismiss only the individual alert in GitHub and select the **False positive** reason. Record the decision in the related issue or security review using:

- Alert URL and CodeQL rule ID
- Affected file and location
- Reviewer and review date
- Why the reported path cannot be exploited in this application

Do not disable a CodeQL query or broadly suppress a rule to clear alerts. If a suppression is genuinely necessary, scope it to the smallest applicable location and document the reason for future reviewers.

Revisit dismissed alerts when the affected code or its data flow changes.
