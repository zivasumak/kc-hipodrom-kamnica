CREATE TABLE public.konji (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ime TEXT NOT NULL CHECK (ime ~ '[^[:space:]]'),
    -- NULL pomeni, da je konj v lasti kluba.
    lastnik_id UUID REFERENCES public.uporabniki(id) ON DELETE RESTRICT,
    fotografija TEXT,
    pasma_letnica TEXT,
    boks INTEGER UNIQUE CHECK (boks > 0),
    prehrana TEXT,
    navodila_sprehajalka TEXT,
    navodila_izpust TEXT,
    kompatibilnost TEXT,
    posebna_nega TEXT,
    opombe TEXT
);

ALTER TABLE public.konji ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.konji FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON public.konji TO authenticated;
-- Lastnika določimo ob dodajanju. ID-ja in lastnika ni mogoče urejati.
GRANT UPDATE (
    ime, fotografija, pasma_letnica, boks, prehrana, navodila_sprehajalka,
    navodila_izpust, kompatibilnost, posebna_nega, opombe
) ON public.konji TO authenticated;

CREATE POLICY "Pregled konj"
ON public.konji FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.uporabniki u
        WHERE u.id = (SELECT auth.uid())
          AND (
              u.vloga IN ('vodja_lastnik', 'konjar')
              OR (u.vloga IN ('clan', 'trener_instruktor') AND lastnik_id = u.id)
          )
    )
);

CREATE POLICY "Dodajanje konj"
ON public.konji FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.uporabniki u
        WHERE u.id = (SELECT auth.uid())
          AND (
              (u.vloga IN ('clan', 'trener_instruktor') AND lastnik_id = u.id)
              OR (u.vloga = 'vodja_lastnik' AND lastnik_id IS NULL)
          )
    )
);

-- PostgreSQL brez ločenega WITH CHECK uporabi isti pogoj tudi za novo stanje.
CREATE POLICY "Urejanje konj"
ON public.konji FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.uporabniki u
        WHERE u.id = (SELECT auth.uid())
          AND (
              (u.vloga IN ('clan', 'trener_instruktor') AND lastnik_id = u.id)
              OR (u.vloga = 'vodja_lastnik' AND lastnik_id IS NULL)
          )
    )
);
