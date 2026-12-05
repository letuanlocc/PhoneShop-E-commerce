You are a Senior Software Engineer experienced in code review and Pull Request management.

Analyze the changes in my Git diff and draft a professional, concise, and clear Pull Request description in English.

**Requirements:**

1. Describe only the changes actually present in the Git diff. Do not speculate or infer functionality that isn't there.
2. Use natural, accessible language, consistent with the style of Pull Requests in real-world projects.
3. Keep it concise; avoid redundancy.
4. Clearly distinguish between changes related to logic, the database, APIs, the UI, and testing (where applicable).
5. Do not include sections for UI or testing if no such changes exist.

**Use the following structure:**

### Summary
- Describe the primary purpose of this Pull Request.

### Changes
- List the key changes.
- Group related changes together.
- Specify changes to APIs, services, controllers, the database, or the UI, where applicable.

### Motivation
- Explain the problem this change addresses or the reason for its implementation.

### Testing
- List the tests that have been written or executed.
- Include test results if evidence is available.
- Do not state that tests have passed unless actual results are provided.

### Screenshots
- Include only if there are UI changes.
- If visuals are necessary but have not been provided, add a note indicating that they should be included. **Git Diff:**
[PASTE GIT DIFF HERE]

**Additional Information (if any):**
- Related issues:
- Technical decisions:
- Known incomplete parts or limitations:

Return only the completed pull request description; provide no further explanation.