-- Event RSVPs ("Going" / "Maybe") for the Events Hub. Run once in the Supabase SQL editor.
-- Members can see who is coming; only a verified member can set their own RSVP.
CREATE TABLE IF NOT EXISTS public.event_rsvps (
  event_id text NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
  member_id text NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('going','maybe')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, member_id)
);
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS event_rsvps_read ON public.event_rsvps;
CREATE POLICY event_rsvps_read ON public.event_rsvps FOR SELECT TO anon, authenticated USING (true);
REVOKE ALL ON public.event_rsvps FROM anon, authenticated;
GRANT SELECT ON public.event_rsvps TO anon, authenticated;

-- p_status: 'going', 'maybe', or NULL to clear the RSVP.
CREATE OR REPLACE FUNCTION public.set_event_rsvp(p_event_id text, p_member_id text, p_member_pin text, p_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.members WHERE id=p_member_id AND pin=p_member_pin AND lower(coalesce(status,'')) NOT IN ('suspended','dismissed')) THEN
    RAISE EXCEPTION 'Member verification failed';
  END IF;
  IF p_status IS NULL THEN
    DELETE FROM public.event_rsvps WHERE event_id=p_event_id AND member_id=p_member_id;
  ELSIF p_status IN ('going','maybe') THEN
    INSERT INTO public.event_rsvps(event_id,member_id,status) VALUES(p_event_id,p_member_id,p_status)
    ON CONFLICT (event_id,member_id) DO UPDATE SET status=EXCLUDED.status, updated_at=now();
  ELSE
    RAISE EXCEPTION 'Invalid RSVP status';
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.set_event_rsvp(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_event_rsvp(text,text,text,text) TO anon, authenticated;
