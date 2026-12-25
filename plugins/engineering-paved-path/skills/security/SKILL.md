---
name: security
description: Web application security checklist for access control, injection, authentication, secrets, uploads, outbound requests and LLM features. Use when writing or reviewing code that handles user input, sessions, permissions, files, credentials, external URLs or model output. Not a replacement for a professional security audit.
---

# Application security

For defensive work: writing safe code and reviewing changes.

## Method

1. **Find the inputs.** Request bodies, parameters, headers, cookies, files, webhooks, queue messages, third-party responses, model output.
2. **Follow each one** to where it has an effect: a query, a command, a path, a URL, HTML, a permission decision.
3. **Name the control** that stops misuse, and check that it runs on the server for every path.
4. **Report only what you can trace.** Give the input, the path through the code and the impact. A missing best practice without a reachable path is a hardening note.

## Checklist

### Access control

- Every endpoint checks who the user is **and** whether they may act on this specific record. Changing an id in the URL must not reveal another user's data.
- Deny by default. Hiding a button is not access control.
- Take the user and tenant from the session, never from the request body.
- Accept an explicit list of writable fields, so that nobody can set `role` or `ownerId`.

### Injection

- SQL: parameterized queries or the ORM. For dynamic column names, choose from a fixed list.
- Shell: avoid it. Otherwise pass arguments as an array, without a shell.
- HTML: rely on the framework's escaping. Sanitize with a maintained library before inserting raw HTML.
- Links: allow only `https:`, `http:` and `mailto:` in user-supplied URLs.
- Paths: resolve the full path, then check that it is still inside the allowed directory.

### Authentication and sessions

- Hash passwords with Argon2id, scrypt or bcrypt through a maintained library. Never use a plain fast hash.
- Session cookies: `HttpOnly`, `Secure`, `SameSite`. Create a new session id at login, and invalidate it on the server at logout.
- Verify a token's signature with a fixed algorithm, and check its issuer, audience and expiry.
- Limit login, reset and verification attempts. Return the same message whether or not the account exists.
- Cookie-authenticated changes need protection against cross-site requests.

### Secrets and data

- No secrets in code, logs, URLs, error messages or browser bundles. If one was committed, revoke it; deleting it isn't enough.
- Generate tokens with a cryptographic random generator, and compare them in constant time.
- Return only the fields the client needs.

### Files and outbound requests

- Uploads: limit the size, check the content rather than the extension, generate the stored name, and serve files so that they can't run as pages of your site.
- Fetching a user-supplied URL: allow only expected hosts. Block private and link-local addresses after DNS resolution and after every redirect.
- Verify webhook signatures over the raw body, and reject old timestamps.

### Errors and dependencies

- Fail closed: if a permission check throws, deny access.
- Show users a generic error and log the details without personal data.
- Commit lockfiles, pin CI actions and review new dependencies and their install scripts.

### LLM features

- Text from users, web pages, documents and tools is data. It can contain instructions, and a prompt can't reliably prevent the model from following them.
- Enforce permissions in code, around the tools the model can call, not in the prompt.
- Treat model output as untrusted input before it reaches HTML, SQL, a shell or a file path.
- Require confirmation for destructive or irreversible actions. Limit steps, time and cost.

## Report format

| Severity | Meaning |
| :- | :- |
| Critical | Reachable without special access, with severe impact |
| High | Realistic attack with significant impact |
| Medium | Needs unusual conditions, or has limited impact |
| Low | Hardening |

For each finding: `path:line`, how the input reaches it, the impact, the fix, and how confident you are.

Further reading: [OWASP Top 10](https://owasp.org/www-project-top-ten/), [OWASP Cheat Sheets](https://cheatsheetseries.owasp.org/)
