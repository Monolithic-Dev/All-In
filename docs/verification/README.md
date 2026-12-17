# Offline document/fixture verification
Run from package root: python verification/reference_rules.py; python verification/economics.py. Standard library only, no network calls. Reference rules check one independent fictional meal bundle per venue (not full production solver, SDK, database, UI or consent implementation). They verify budget/time arithmetic, known-vs-unknown and canonical repair. Production TS implementation, security and concurrency tests still required. The economics check reproduces illustrative arithmetic, not actual margins or student behaviour. See test_output.txt for this turn's actual results.

Document structure audit: document_audit.txt.
