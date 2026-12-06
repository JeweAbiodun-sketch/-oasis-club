-- Phase 1 foundation. Apply in Supabase before deploying the live-video service.
-- Video credentials must only be issued by a trusted server, never by this SQL
-- or by the browser. The browser cannot read or write these tables directly.
CREATE TABLE IF NOT EXISTS public.club_broadcasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  creator_id text NOT NULL,
  room_name text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'live' CHECK (status IN ('live','ended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS club_broadcasts_one_live
  ON public.club_broadcasts ((status)) WHERE status = 'live';

CREATE TABLE IF NOT EXISTS public.club_broadcast_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  broadcast_id uuid NOT NULL REFERENCES public.club_broadcasts(id),
  member_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('comment','reaction')),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'reaction' OR body IN ('❤️','👍','👏'))
);
CREATE INDEX IF NOT EXISTS club_broadcast_messages_order ON public.club_broadcast_messages (broadcast_id, id);
ALTER TABLE public.club_broadcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_broadcast_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_broadcasts, public.club_broadcast_messages FROM anon, authenticated;

-- Existing PIN authentication is checked on every request. Never return PINs.
CREATE OR REPLACE FUNCTION public.club_broadcast_auth(p_member_id text, p_pin text)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.members
    WHERE id = p_member_id AND pin = p_pin AND lower(coalesce(status,'')) = 'active');
$$;
REVOKE ALL ON FUNCTION public.club_broadcast_auth(text,text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.club_broadcast_history(p_member_id text, p_pin text)
RETURNS TABLE(id uuid, title text, creator_id text, status text, created_at timestamptz, ended_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.club_broadcast_auth(p_member_id,p_pin) THEN RAISE EXCEPTION 'Authentication failed'; END IF;
  RETURN QUERY SELECT b.id,b.title,b.creator_id,b.status,b.created_at,b.ended_at
    FROM public.club_broadcasts b ORDER BY b.created_at DESC LIMIT 50;
END; $$;

CREATE OR REPLACE FUNCTION public.club_broadcast_conversation(p_member_id text, p_pin text, p_broadcast_id uuid)
RETURNS TABLE(id bigint, member_id text, kind text, body text, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.club_broadcast_auth(p_member_id,p_pin) THEN RAISE EXCEPTION 'Authentication failed'; END IF;
  RETURN QUERY SELECT m.id,m.member_id,m.kind,m.body,m.created_at
    FROM public.club_broadcast_messages m WHERE m.broadcast_id=p_broadcast_id ORDER BY m.id DESC LIMIT 200;
END; $$;

CREATE OR REPLACE FUNCTION public.club_broadcast_post(p_member_id text, p_pin text, p_broadcast_id uuid, p_kind text, p_body text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.club_broadcast_auth(p_member_id,p_pin) THEN RAISE EXCEPTION 'Authentication failed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.club_broadcasts WHERE id=p_broadcast_id AND status='live') THEN
    RAISE EXCEPTION 'Broadcast is not live';
  END IF;
  INSERT INTO public.club_broadcast_messages(broadcast_id,member_id,kind,body)
    VALUES (p_broadcast_id,p_member_id,p_kind,btrim(p_body));
END; $$;
REVOKE ALL ON FUNCTION public.club_broadcast_history(text,text), public.club_broadcast_conversation(text,text,uuid), public.club_broadcast_post(text,text,uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.club_broadcast_history(text,text), public.club_broadcast_conversation(text,text,uuid), public.club_broadcast_post(text,text,uuid,text,text) TO anon, authenticated;
