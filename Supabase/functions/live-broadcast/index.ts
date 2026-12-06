// Keep the Agora app certificate and Supabase service role key server-side.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { RtcTokenBuilder, RtcRole } from 'npm:agora-token@2.0.5';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {status, headers: {...cors, 'Content-Type': 'application/json'}});
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {auth: {persistSession: false}});
const appId = Deno.env.get('AGORA_APP_ID');
const certificate = Deno.env.get('AGORA_APP_CERTIFICATE');
const maxMs = 90 * 60 * 1000;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: cors});
  if (req.method !== 'POST') return json({error: 'Method not allowed'}, 405);
  try {
    const b = await req.json();
    const memberId = typeof b.memberId === 'string' ? b.memberId : '';
    const pin = typeof b.pin === 'string' ? b.pin : '';
    const {data: allowed, error: authError} = await admin.rpc('club_broadcast_check_pin', {p_member_id: memberId, p_pin: pin});
    if (authError) throw authError;
    if (!allowed) return json({error: 'Sign-in could not be verified, or too many attempts were made. Try again later.'}, 401);

    const {error: expiryError} = await admin.from('club_broadcasts').update({status: 'ended', ended_at: new Date().toISOString()}).eq('status', 'live').lt('created_at', new Date(Date.now() - maxMs).toISOString());
    if (expiryError) throw expiryError;
    if (b.action === 'status') {
      const {data, error} = await admin.from('club_broadcasts').select('status').eq('id', b.broadcastId).maybeSingle();
      if (error) throw error;
      return json({live: data?.status === 'live'});
    }
    if (b.action === 'delete') {
      const {data: secretary, error: roleError} = await admin.from('members').select('role').eq('id', memberId).single();
      if (roleError) throw roleError;
      if (secretary.role !== 'Secretary') return json({error: 'Only the Secretary can delete broadcasts.'}, 403);
      const {error} = await admin.rpc('club_broadcast_delete', {p_member_id: memberId, p_pin: pin, p_broadcast_id: b.broadcastId});
      if (error) throw error;
      return json({ok: true});
    }
    if (['history', 'conversation', 'post'].includes(b.action)) {
      const args: Record<string, unknown> = {p_member_id: memberId, p_pin: pin};
      if (b.action !== 'history') args.p_broadcast_id = b.broadcastId;
      if (b.action === 'post') { args.p_kind = b.kind; args.p_body = b.body; }
      const fn = b.action === 'history' ? 'club_broadcast_history' : b.action === 'conversation' ? 'club_broadcast_conversation' : 'club_broadcast_post';
      const {data, error} = await admin.rpc(fn, args);
      if (error) throw error;
      return json({data});
    }
    if (!appId || !certificate || Deno.env.get('AGORA_COHOST_AUTH_CONFIRMED') !== 'true') return json({error: 'Live video is not configured yet.'}, 503);
    if (b.action === 'start') {
      const title = typeof b.title === 'string' ? b.title.trim() : '';
      if (!title || title.length > 120) return json({error: 'Enter a title of up to 120 characters.'}, 400);
      const {data, error} = await admin.from('club_broadcasts').insert({title, creator_id: memberId, room_name: `oasis-${crypto.randomUUID().replaceAll('-', '')}`}).select('id').single();
      if (error) return json({error: 'A broadcast may already be live. Please refresh and try again.'}, 409);
      return json({id: data.id});
    }
    if (b.action === 'join' || b.action === 'end') {
      const {data: row, error} = await admin.from('club_broadcasts').select('*').eq('id', b.broadcastId).eq('status', 'live').maybeSingle();
      if (error) throw error;
      if (!row) return json({error: 'This broadcast has ended.'}, 404);
      if (b.action === 'end') {
        if (row.creator_id !== memberId) return json({error: 'Only the creator can end this broadcast.'}, 403);
        const {error: updateError} = await admin.from('club_broadcasts').update({status: 'ended', ended_at: new Date().toISOString()}).eq('id', row.id).eq('status', 'live');
        if (updateError) throw updateError;
        return json({ok: true});
      }
      const remaining = Math.floor((new Date(row.created_at).getTime() + maxMs - Date.now()) / 1000);
      if (remaining <= 0) return json({error: 'This broadcast has ended.'}, 404);
      const uid = crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646 + 1;
      const host = row.creator_id === memberId;
      const token = RtcTokenBuilder.buildTokenWithUid(appId, certificate, row.room_name, uid, host ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER, remaining, remaining);
      return json({appId, channel: row.room_name, uid, token, host});
    }
    return json({error: 'Unknown action'}, 400);
  } catch (e) {
    console.error('Live broadcast request failed', e instanceof Error ? e.message : 'unknown error');
    return json({error: 'Unable to complete the request. Please try again.'}, 500);
  }
});
