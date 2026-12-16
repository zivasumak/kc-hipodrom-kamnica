-- RLS lahko skrije konja. Tloris sme razkriti samo obstoj dodelitve.
CREATE FUNCTION public.boks_dodeljen(p_boks_id BIGINT)
RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.uporabniki WHERE id = auth.uid()) THEN
        RAISE EXCEPTION 'Za pregled boksa se prijavi.' USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.objekti WHERE id = p_boks_id AND vrsta = 'boks') THEN
        RAISE EXCEPTION 'Boks ne obstaja.' USING ERRCODE = 'P0002';
    END IF;

    RETURN EXISTS (SELECT 1 FROM public.konji WHERE boks_id = p_boks_id);
END;
$$;

REVOKE ALL ON FUNCTION public.boks_dodeljen(BIGINT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.boks_dodeljen(BIGINT) TO authenticated;
