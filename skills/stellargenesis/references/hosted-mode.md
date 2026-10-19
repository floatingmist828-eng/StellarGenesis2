# Self-deployed Service

Use a server URL provided by the user or configured in the skill settings. There is no built-in public hosted endpoint or shared generation quota.

1. Request `GET {url}/api/health` and retain the response cookies in a private cookie jar.
2. If access control is enabled, request `POST {url}/api/access-code/verify` with `{"code":"<access-code>"}` and retain its response cookies as well.
3. Use the same cookie jar for classroom generation, job polling, classroom retrieval and media requests. Anonymous identity and access-code authorization are separate cookies.
4. Follow [generate-flow.md](generate-flow.md). Provider credentials and model defaults must be configured on the selected server before generation.

Classroom and task links are private to the current identity. Opening a link in another browser or installation does not share the original user's data. Do not place session cookies in documentation, logs or exported classroom packages.

If the service cannot be reached or authorization fails, report the actual error and check the configured server URL or access code. Do not assume a daily quota or request credentials for an unrelated hosted service.
