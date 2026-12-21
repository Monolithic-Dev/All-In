# Known limitations

## Product boundary

- All restaurant, price, slot, capacity, and timing evidence in the default journey is synthetic fixture data.
- AllIn does not place orders, reserve tables, process payments, or send provider writes.
- The Swiggy MCP adapter is read-only and allowlisted. Live calls require an explicitly authorized environment; credentials are encrypted server-side and bound to the signed-in AllIn account, but live provider execution is not proven by the local stub.
- The local MCP stub is a contract rehearsal, not the Swiggy server and not evidence of provider schema compatibility.

## Evidence boundary

- No primary campus research, venue permission dataset, or paired concept-task recording is checked in.
- Economics values are hypothetical sensitivity inputs and must not be reported as observed margins or conversion.
- No public deployment, production monitoring, or official challenge submission is claimed.

## Runtime boundary

- The in-memory rate limiter is suitable for a single-process demo only; a multi-instance deployment needs a shared atomic store.
- Full integration and browser regression must be rerun after the current database/auth migration on an isolated PostgreSQL environment.
- OpenAPI route inventory tests do not replace runtime response-conformance testing.

