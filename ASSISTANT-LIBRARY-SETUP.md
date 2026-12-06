# Private assistant library setup

1. Apply `33_live_broadcast_security.sql` if it is not already installed, then
   apply `36_private_assistant_library.sql` in the Supabase SQL editor.
2. Deploy `supabase/functions/assistant-library`. The function uses Supabase's
   service role and the existing PIN attempt limiter; never expose that key.
3. Publish the updated `index.html`. The library is on the Constitution page
   for active members whose personal account is Secretary or President. Shared
   officer PIN sessions do not have a personal member identity and cannot use it.
4. Test listing and edits with each authorized account; test listing, editing,
   deletion and direct database access with an ordinary member and with a former
   officer. Verify that assistant conversations for other users do not contain
   library entries. Test logout and account switching on the same device.

Entries are treated as verified by the officer entering them, not independently
fact-checked. The source and verification date are required. If a configured AI
provider is enabled, all library entries are sent to that provider when an
authorized officer asks a question; the local fallback does not use them.
The system does not currently enforce per-entry visibility or source validity.
