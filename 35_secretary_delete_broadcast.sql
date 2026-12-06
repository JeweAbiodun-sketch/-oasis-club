-- Run after 32_live_broadcasts.sql and 33_live_broadcast_security.sql.
-- Deletion is atomic and limited to ended broadcasts. Only the Edge Function
-- service role may call this function; the member's PIN and role are checked again.
CREATE OR REPLACE FUNCTION public.club_broadcast_delete(p_member_id text, p_pin text, p_broadcast_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE broadcast_status text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.members m WHERE m.id = p_member_id AND m.pin = p_pin
                 AND m.role = 'Secretary' AND lower(coalesce(m.status, '')) = 'active') THEN
    RAISE EXCEPTION 'Only the active Secretary can delete broadcasts';
  END IF;
  SELECT status INTO broadcast_status FROM public.club_broadcasts WHERE id = p_broadcast_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Broadcast not found'; END IF;
  IF broadcast_status <> 'ended' THEN RAISE EXCEPTION 'End the broadcast before deleting it'; END IF;
  DELETE FROM public.club_broadcast_messages WHERE broadcast_id = p_broadcast_id;
  DELETE FROM public.club_broadcasts WHERE id = p_broadcast_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.club_broadcast_delete(text,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_broadcast_delete(text,text,uuid) TO service_role;
NOTIFY pgrst, 'reload schema';
