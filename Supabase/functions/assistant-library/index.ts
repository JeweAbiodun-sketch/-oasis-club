import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const json = (body: unknown, status=200) => new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
const admin = createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
Deno.serve(async (req:Request) => {
  if(req.method==='OPTIONS') return new Response('ok',{headers:cors});
  if(req.method!=='POST') return json({error:'Method not allowed'},405);
  try {
    const b=await req.json();
    const memberId=typeof b.memberId==='string'?b.memberId:'';
    const pin=typeof b.pin==='string'?b.pin:'';
    const {data:allowed,error:authError}=await admin.rpc('club_broadcast_check_pin',{p_member_id:memberId,p_pin:pin});
    if(authError) throw authError;
    if(!allowed) return json({error:'Sign-in could not be verified, or too many attempts were made.'},401);
    if(!['list','save','delete'].includes(b.action)) return json({error:'Unknown action'},400);
    const {data,error}=await admin.rpc('assistant_library_access',{p_member_id:memberId,p_pin:pin,p_action:b.action,p_entry:b.entry||{}});
    if(error){console.error('Library operation failed',error.code);return json({error:'Unable to access the library. Check your role and entry details.'},403);}
    return json({data});
  } catch(e) {console.error('Library request failed',e instanceof Error?e.message:'unknown error');return json({error:'Unable to access the library.'},500);}
});
