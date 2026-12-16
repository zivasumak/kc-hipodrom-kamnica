-- Sestavljeni ključ preveri tudi vrsto in prepreči njeno naknadno spremembo.
ALTER TABLE public.objekti ADD UNIQUE (id, vrsta);
ALTER TABLE public.konji
    ADD COLUMN boks_id BIGINT UNIQUE,
    ADD COLUMN boks_vrsta TEXT GENERATED ALWAYS AS ('boks'::text) STORED NOT NULL,
    ADD CONSTRAINT konji_boks_fkey FOREIGN KEY (boks_id, boks_vrsta)
        REFERENCES public.objekti (id, vrsta) ON UPDATE RESTRICT ON DELETE RESTRICT;

-- Potrjena preslikava začasnih številk 1–10 po oznaki A01, nikoli po ID-ju.
DO $$
BEGIN
    UPDATE public.konji k
    SET boks_id = o.id
    FROM public.objekti o
    WHERE k.boks BETWEEN 1 AND 10 AND o.oznaka = 'b' || k.boks AND o.vrsta = 'boks';

    IF EXISTS (SELECT 1 FROM public.konji WHERE boks IS NOT NULL AND boks_id IS NULL) THEN
        RAISE EXCEPTION 'Prenos ni uspel. Preveri stare številke, oznake in vrsto boksov A01.';
    END IF;
END;
$$;

ALTER TABLE public.konji DROP COLUMN boks;

-- Običajni obrazec ne sme nastaviti boksa niti ob dodajanju konja.
REVOKE INSERT, UPDATE ON public.konji FROM PUBLIC, anon, authenticated;
GRANT INSERT (
    ime, lastnik_id, fotografija, pasma, letnica_rojstva, prehrana,
    navodila_sprehajalka, navodila_izpust, kompatibilnost, posebna_nega, opombe
), UPDATE (
    ime, fotografija, pasma, letnica_rojstva, prehrana,
    navodila_sprehajalka, navodila_izpust, kompatibilnost, posebna_nega, opombe
) ON public.konji TO authenticated;

CREATE FUNCTION public.dodeli_boks(p_konj_id BIGINT, p_boks_id BIGINT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.uporabniki WHERE id = auth.uid() AND vloga = 'vodja_lastnik'
    ) THEN
        RAISE EXCEPTION 'Bokse lahko dodeljuje samo vodja.' USING ERRCODE = '42501';
    END IF;

    -- Tuji ključ preveri obstoj in vrsto boksa, UNIQUE tudi sočasne dodelitve.
    UPDATE public.konji SET boks_id = p_boks_id WHERE id = p_konj_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Konj ne obstaja.' USING ERRCODE = 'P0002';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.dodeli_boks(BIGINT, BIGINT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.dodeli_boks(BIGINT, BIGINT) TO authenticated;
