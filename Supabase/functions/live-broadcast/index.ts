// Deploy after 32_live_broadcasts.sql and 33_live_broadcast_security.sql.
// Requires the DAILY_API_KEY secret. Never put this key in browser code.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), {status, headers: {...cors, 'Content-Type': 'application/json'}});
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {auth: {persistSession: false}});
const dailyKey = Deno.env.get('DAILY_API_KEY');
const maxSeconds = 90 * 60;

async function daily(path: string, method = 'GET', body?: unknown) {
  if (!dailyKey) throw new Error('Live video is not configured yet.');
  const res = await fetch('https://api.daily.co/v1'+path, {method, headers: {'Authorization': `Bearer ${dailyKey}`, 'Content-Type': 'application/json'}, ...(body ? {body: JSON.stringify(body)} : {})});
  if (method === 'DELETE' && res.status === 404) return {};
  if (!res.ok) {
    // Log a bounded, redacted diagnostic in the server logs, never the API key.
    let detail = '';
    try { const result = await res.json(); detail = [result.error, result.info].filter(x => typeof x === 'string').join(': ').slice(0, 500); } catch (_) { /* no JSON diagnostic */ }
    if (dailyKey) detail = detail.split(dailyKey).join('[redacted]');
    detail = detail.replace(/(token|key|authorization)\s*[:=]\s*\S+/gi, '$1=[redacted]');
    console.error('Daily request failed', path === '/rooms' ? '/rooms' : '/room-or-token', res.status, detail);
    throw new Error('The video service is temporarily unavailable.');
  }
  if (res.status === 204) return {};
  return await res.json();
}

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
    const {data: member, error: memberError} = await admin.from('members').select('name').eq('id', memberId).single();
    if (memberError) throw memberError;
    // End abandoned broadcasts after the provider's absolute room expiry.
    await admin.from('club_broadcasts').update({status:'ended', ended_at:new Date().toISOString()}).eq('status','live').lt('created_at',new Date(Date.now()-maxSeconds*1000).toISOString());

    if (b.action === 'history' || b.action === 'conversation' || b.action === 'post') {
      const args: Record<string, unknown> = {p_member_id:memberId,p_pin:pin};
      if (b.action !== 'history') args.p_broadcast_id=b.broadcastId;
      if (b.action === 'post') {args.p_kind=b.kind; args.p_body=b.body;}
      const fn = b.action === 'history' ? 'club_broadcast_history' : b.action === 'conversation' ? 'club_broadcast_conversation' : 'club_broadcast_post';
      const {data,error} = await admin.rpc(fn,args);
      if (error) throw error;
      return json({data});
    }
    if (!dailyKey) return json({error:'Live video is not configured yet.'},503);

    if (b.action === 'start') {
      const title=typeof b.title==='string' ? b.title.trim() : '';
      if (!title || title.length>120) return json({error:'Enter a title of up to 120 characters.'},400);
      const roomName='oasis-'+crypto.randomUUID().replaceAll('-','').slice(0,20);
      const {data: row,error} = await admin.from('club_broadcasts').insert({title,creator_id:memberId,room_name:roomName}).select().single();
      if (error) return json({error:'A broadcast may already be live. Please refresh and try again.'},409);
      try {
        const exp=Math.floor(new Date(row.created_at).getTime()/1000)+maxSeconds;
        // Use the account's configured participant limit; Daily rejected 31 for
        // this account. Confirm the effective capacity before a full club event.
        await daily('/rooms','POST',{name:roomName,privacy:'private',properties:{exp,eject_at_room_exp:true,enable_chat:false}});
      } catch (e) {
        await admin.from('club_broadcasts').update({status:'ended',ended_at:new Date().toISOString()}).eq('id',row.id);
        throw e;
      }
      return json({id:row.id});
    }
    if (b.action === 'join' || b.action === 'end') {
      const {data: row,error} = await admin.from('club_broadcasts').select('*').eq('id',b.broadcastId).eq('status','live').maybeSingle();
      if (error) throw error;
      if (!row) return json({error:'This broadcast has ended.'},404);
      if (b.action === 'end') {
        if (row.creator_id!==memberId) return json({error:'Only the creator can end this broadcast.'},403);
        // Deleting the room disconnects its participants and prevents rejoining.
        await daily('/rooms/'+encodeURIComponent(row.room_name),'DELETE');
        const {error: updateError}=await admin.from('club_broadcasts').update({status:'ended',ended_at:new Date().toISOString()}).eq('id',row.id).eq('status','live');
        if (updateError) throw updateError;
        return json({ok:true});
      }
      const host=row.creator_id===memberId;
      const exp=Math.floor(new Date(row.created_at).getTime()/1000)+maxSeconds;
      const [room,token]=await Promise.all([
        daily('/rooms/'+encodeURIComponent(row.room_name)),
        daily('/meeting-tokens','POST',{properties:{room_name:row.room_name,exp,eject_at_token_exp:true,is_owner:host,user_name:member.name||'Club member',user_id:memberId,start_video_off:!host,start_audio_off:!host,enable_recording_ui:false,permissions:{canSend:host}}})
      ]);
      return json({url:room.url,token:token.token,host});
    }
    return json({error:'Unknown action'},400);
  } catch (e) {
    console.error('Live broadcast request failed',e);
    return json({error: e instanceof Error && e.message.startsWith('Live video') ? e.message : 'Unable to complete the request. Please try again.'},500);
  }
});
