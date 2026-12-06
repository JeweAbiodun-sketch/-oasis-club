# Club live setup

This is a first implementation, not yet deployed or verified against a Daily
account. Keep it in testing until the checks below pass.

1. Apply `32_live_broadcasts.sql` once, followed by
   `33_live_broadcast_security.sql` in the Supabase SQL editor. The second
   migration removes direct access to the first migration's PIN-protected
   functions and adds a PIN attempt limit. Apply it before enabling this feature.
2. Create a Daily account and obtain its API key. Configure it as the Supabase
   Edge Function secret `DAILY_API_KEY` (never paste it into the app or commit it).
3. Deploy `supabase/functions/live-broadcast` using the Supabase CLI or dashboard.
   Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the function.
   The existing app invokes the function with the project's public anon key.
4. Publish the changed `index.html` using the app's normal deployment process.
   A Daily room is private, uses the account's participant limit and expires after
   90 minutes. Confirm the effective limit supports the club before a full event.
   An abandoned broadcast is marked ended when another live-feature request
   arrives after its expiry. The creator must end it explicitly to stop sooner.

Before use, test two signed-in members on real devices, camera/microphone access,
private-room access without a token, viewer publishing restrictions, failed PINs,
simultaneous start attempts, host disconnect/rejoin, end/ejection, and expiry.
Test on the installed mobile app as well as a browser. Daily usage is not capped
automatically by this code: monitor the provider dashboard to prevent charges.

Comments and reactions are persisted; the interface displays the latest 200 per
broadcast. Local recording, replay uploads and the approval workflow are later
phases and are not implemented. The old Facebook player is still present.
