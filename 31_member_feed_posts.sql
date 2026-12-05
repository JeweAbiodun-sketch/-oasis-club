-- Allow active members to publish text posts without granting event-creation rights.
CREATE OR REPLACE FUNCTION public.add_member_feed_post(p_id text, p_member_id text, p_member_pin text, p_body text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.members WHERE id=p_member_id AND pin=p_member_pin AND lower(coalesce(status,''))='active') THEN
    RAISE EXCEPTION 'Member verification failed';
  END IF;
  IF p_id IS NULL OR length(p_id) NOT BETWEEN 1 AND 100 OR p_body IS NULL OR length(btrim(p_body)) NOT BETWEEN 1 AND 2000 THEN
    RAISE EXCEPTION 'Post must be between 1 and 2000 characters';
  END IF;
  INSERT INTO public.event_memories(id,event_id,title,caption,media_url,media_path,media_type,poster_url,created_by_member_id)
  VALUES(p_id,'','',btrim(p_body),'','','text','',p_member_id);
END $$;
REVOKE ALL ON FUNCTION public.add_member_feed_post(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_member_feed_post(text,text,text,text) TO anon, authenticated;
