# Temporary Guest Access

User-approved hotfix for unavailable SMS verification, based on release 56811ae.

- `lib/guest-access.ts` enables guest access for both the UI and chat endpoint. Set its flag to false and redeploy to restore SMS login.
- Guest questions and answers are kept only in the current page. The chat route does not create a Supabase account client, access personal conversations, or save messages. Existing account history and feedback endpoints still require authentication.
- Requests containing a stored conversation ID are rejected in guest mode. The previous user question may be supplied explicitly for follow-up context; it is length-checked and does not authorize access to any account.
- Best-effort limits: 10 requests per IP per 10 minutes, 100 requests per hour per server instance, 4 simultaneous requests per instance. These are not a distributed quota or billing cap; replicas and restarts have independent counters. Use provider-level distributed controls for a permanent public service.
- Production build and type checks pass. Guest route and limit tests pass. Full suite: 101 passed, 1 existing theme test failed because it asserts obsolete color constants. The baseline CSS and theme test are unchanged; the hotfix does not alter that assertion to hide the failure.
- Existing database permissions, credentials, and source data are unchanged.
