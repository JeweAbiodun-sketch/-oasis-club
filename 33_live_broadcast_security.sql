-- Apply after 32_live_broadcasts.sql. All live-feature calls go via the Edge
-- Function, which enforces the PIN attempt limit before accessing these APIs.
REVOKE EXECUTE ON FUNCTION public.club_broadcast_history(text,text), public.club_broadcast_conversation(text,text,uuid), public.club_broadcast_post(text,text,uuid,text,text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_broadcast_history(text,text), public.club_broadcast_conversation(text,text,uuid), public.club_broadcast_post(text,text,uuid,text,text) TO service_role;

CREATE TABLE IF NOT EXISTS public.club_broadcast_pin_attempts (
  member_id text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0
);
ALTER TABLE public.club_broadcast_pin_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_broadcast_pin_attempts FROM anon, authenticated;

-- Uses an atomic row lock so concurrent wrong guesses cannot evade the limit.
-- Returns false rather than raising: failed attempts must be committed.
CREATE OR REPLACE FUNCTION public.club_broadcast_check_pin(p_member_id text,p_pin text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.club_broadcast_pin_attempts%ROWTYPE; ok boolean;
BEGIN
  IF p_member_id IS NULL OR length(p_member_id)>128 OR p_pin IS NULL OR length(p_pin)>16 THEN RETURN false; END IF;
  INSERT INTO public.club_broadcast_pin_attempts(member_id) VALUES(p_member_id) ON CONFLICT DO NOTHING;
  SELECT * INTO r FROM public.club_broadcast_pin_attempts WHERE member_id=p_member_id FOR UPDATE;
  IF r.window_start < now()-interval '15 minutes' THEN
    UPDATE public.club_broadcast_pin_attempts SET window_start=now(),attempts=0 WHERE member_id=p_member_id;
    r.attempts:=0;
  END IF;
  IF r.attempts >= 5 THEN RETURN false; END IF;
  ok:=public.club_broadcast_auth(p_member_id,p_pin);
  IF ok THEN DELETE FROM public.club_broadcast_pin_attempts WHERE member_id=p_member_id;
  ELSE UPDATE public.club_broadcast_pin_attempts SET attempts=attempts+1 WHERE member_id=p_member_id; END IF;
  RETURN ok;
END; $$;
REVOKE ALL ON FUNCTION public.club_broadcast_check_pin(text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_broadcast_check_pin(text,text) TO service_role;
