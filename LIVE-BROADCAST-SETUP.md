# Club live: Agora

This is an unverified integration. Do not deploy for club use until the checks
below pass. End any broadcasts from the previous provider before switching.

1. Apply `32_live_broadcasts.sql` and `33_live_broadcast_security.sql` in that
   order if they have not already been applied.
2. Create an Agora account and an interactive live-streaming project. Enable
   App Certificate token authentication. Enable **co-host token authentication**
   for the project: Agora states that subscriber publishing restrictions only
   work with this setting. Contact Agora support if it is unavailable. Test the
   setting with a modified client before allowing club members to use the app.
3. Configure `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, and
   `AGORA_COHOST_AUTH_CONFIRMED=true` as Supabase Edge Function secrets. Set the
   last secret only after verifying the restriction. Never share the certificate
   in chat or commit it. Supabase supplies its own URL and service role key.
4. Deploy `supabase/functions/live-broadcast` and publish `index.html` together.
   Test the Edge Function's npm dependency in the deployed runtime.
5. Test with two members on desktop and mobile, including the installed app:
   camera/microphone permissions, host rejoin, subscriber publishing denial with
   an altered client, invalid PINs, simultaneous starts, ending, reconnecting,
   expiry and autoplay. Check browser support and account usage in Agora.

The host must end the broadcast. The app asks connected browsers to leave after
the database marks it ended, but this is client-side cooperation, not immediate
provider-side ejection: an altered or disconnected client may remain connected
until Agora enforces the token privileges. The 90-minute database expiry is
processed only on a subsequent request; test actual Agora privilege expiry before
relying on a cutoff. This code has no provider-side spending cap. Recording and
replay are not implemented. Verify the account's free quota and suspension policy.

References: [Agora web quickstart](https://docs.agora.io/en/realtime-media/rtc/get-started-sdk/web)
and [token authentication](https://docs.agora.io/en/realtime-media/rtc/build/authenticate-users/deploy-token-server).
