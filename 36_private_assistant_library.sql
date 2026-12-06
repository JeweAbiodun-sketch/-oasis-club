-- Private assistant library. Run after 33_live_broadcast_security.sql.
CREATE TABLE IF NOT EXISTS public.assistant_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('Policy','FAQ','Event guidance','History')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 5000),
  source text NOT NULL CHECK (char_length(btrim(source)) BETWEEN 1 AND 500),
  verified_on date NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.assistant_library ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.assistant_library FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.assistant_library_access(p_member_id text,p_pin text,p_action text,p_entry jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; entry_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.members m WHERE m.id=p_member_id AND m.pin=p_pin
    AND m.role IN ('Secretary','President') AND lower(coalesce(m.status,''))='active') THEN
    RAISE EXCEPTION 'Access denied';
  END IF;
  IF p_action='list' THEN
    SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.updated_at DESC),'[]'::jsonb) INTO result FROM public.assistant_library t;
    RETURN result;
  ELSIF p_action='save' THEN
    IF coalesce(p_entry->>'id','')='' THEN
      INSERT INTO public.assistant_library(category,title,content,source,verified_on)
      VALUES(p_entry->>'category',btrim(p_entry->>'title'),btrim(p_entry->>'content'),btrim(p_entry->>'source'),(p_entry->>'verified_on')::date);
    ELSE
      entry_id := (p_entry->>'id')::uuid;
      UPDATE public.assistant_library SET category=p_entry->>'category',title=btrim(p_entry->>'title'),content=btrim(p_entry->>'content'),source=btrim(p_entry->>'source'),verified_on=(p_entry->>'verified_on')::date,updated_at=now() WHERE id=entry_id;
      IF NOT FOUND THEN RAISE EXCEPTION 'Entry not found'; END IF;
    END IF;
    RETURN '{"ok":true}'::jsonb;
  ELSIF p_action='delete' THEN
    DELETE FROM public.assistant_library WHERE id=(p_entry->>'id')::uuid;
    IF NOT FOUND THEN RAISE EXCEPTION 'Entry not found'; END IF;
    RETURN '{"ok":true}'::jsonb;
  END IF;
  RAISE EXCEPTION 'Unknown action';
END;
$$;
REVOKE ALL ON FUNCTION public.assistant_library_access(text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.assistant_library_access(text,text,text,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
