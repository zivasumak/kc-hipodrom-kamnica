CREATE TABLE public.zahtevki_opravil (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    konj_id BIGINT NOT NULL REFERENCES public.konji(id) ON DELETE RESTRICT,
    predlagatelj_id UUID NOT NULL REFERENCES public.uporabniki(id) ON DELETE RESTRICT,
    vrsta TEXT NOT NULL CHECK (vrsta IN (
        'hranjenje', 'ciscenje_boksa', 'izpust', 'sprehajalka',
        'krtacenje', 'posebna_nega', 'drugo'
    )),
    datum DATE NOT NULL,
    predvideni_cas TIME NOT NULL,
    navodila TEXT NOT NULL CHECK (navodila ~ '[^[:space:]]'),
    status TEXT NOT NULL DEFAULT 'caka_na_potrditev',
    ustvarjeno_ob TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    odlocil_id UUID REFERENCES public.uporabniki(id) ON DELETE RESTRICT,
    odloceno_ob TIMESTAMPTZ,

    CHECK (
        (status = 'caka_na_potrditev' AND odlocil_id IS NULL AND odloceno_ob IS NULL)
        OR (status IN ('potrjeno', 'zavrnjeno') AND odlocil_id IS NOT NULL AND odloceno_ob IS NOT NULL)
    )
);

CREATE TABLE public.opravila (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    konj_id BIGINT NOT NULL REFERENCES public.konji(id) ON DELETE RESTRICT,
    vrsta TEXT NOT NULL CHECK (vrsta IN (
        'hranjenje', 'ciscenje_boksa', 'izpust', 'sprehajalka',
        'krtacenje', 'posebna_nega', 'drugo'
    )),
    datum DATE NOT NULL,
    predvideni_cas TIME NOT NULL,
    navodila TEXT NOT NULL CHECK (navodila ~ '[^[:space:]]'),
    status TEXT NOT NULL DEFAULT 'nacrtovano',
    ustvaril_id UUID NOT NULL REFERENCES public.uporabniki(id) ON DELETE RESTRICT,
    opomba_lastnika TEXT,
    opomba_ob TIMESTAMPTZ,
    opravil_id UUID REFERENCES public.uporabniki(id) ON DELETE RESTRICT,
    opravljeno_ob TIMESTAMPTZ,
    preklical_id UUID REFERENCES public.uporabniki(id) ON DELETE RESTRICT,
    preklicano_ob TIMESTAMPTZ,
    zahtevek_id BIGINT UNIQUE REFERENCES public.zahtevki_opravil(id) ON DELETE RESTRICT,

    CHECK ((opomba_lastnika IS NULL) = (opomba_ob IS NULL)),
    CHECK (
        (status = 'nacrtovano'
            AND opravil_id IS NULL AND opravljeno_ob IS NULL
            AND preklical_id IS NULL AND preklicano_ob IS NULL)
        OR (status = 'opravljeno'
            AND opravil_id IS NOT NULL AND opravljeno_ob IS NOT NULL
            AND preklical_id IS NULL AND preklicano_ob IS NULL)
        OR (status = 'preklicano'
            AND opravil_id IS NULL AND opravljeno_ob IS NULL
            AND preklical_id IS NOT NULL AND preklicano_ob IS NOT NULL)
    )
);

CREATE INDEX opravila_datum_cas_idx ON public.opravila (datum, predvideni_cas);
CREATE INDEX zahtevki_predlagatelj_idx ON public.zahtevki_opravil (predlagatelj_id);

ALTER TABLE public.opravila ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zahtevki_opravil ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.opravila, public.zahtevki_opravil
FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.opravila_id_seq, public.zahtevki_opravil_id_seq
FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.opravila, public.zahtevki_opravil TO authenticated;

-- RLS na konjih že preveri profil, vlogo in lastništvo.
CREATE POLICY "Pregled opravil vidnih konj"
ON public.opravila FOR SELECT TO authenticated
USING (konj_id IN (SELECT id FROM public.konji));

CREATE POLICY "Pregled zahtevkov za opravila"
ON public.zahtevki_opravil FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.uporabniki u
        WHERE u.id = (SELECT auth.uid())
          AND (u.vloga = 'vodja_lastnik'
               OR (u.vloga IN ('clan', 'trener_instruktor') AND predlagatelj_id = u.id))
    )
);

CREATE FUNCTION public.ustvari_opravilo(
    p_konj_id BIGINT, p_vrsta TEXT, p_datum DATE, p_predvideni_cas TIME, p_navodila TEXT
)
RETURNS BIGINT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    novo_id BIGINT;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.uporabniki WHERE id = auth.uid() AND vloga = 'vodja_lastnik'
    ) THEN
        RAISE EXCEPTION 'Opravilo lahko ustvari samo vodja.';
    END IF;

    INSERT INTO public.opravila (konj_id, vrsta, datum, predvideni_cas, navodila, ustvaril_id)
    VALUES (p_konj_id, p_vrsta, p_datum, p_predvideni_cas, p_navodila, auth.uid())
    RETURNING id INTO novo_id;
    RETURN novo_id;
END;
$$;

CREATE FUNCTION public.uredi_opravilo(
    p_opravilo_id BIGINT, p_vrsta TEXT, p_datum DATE, p_predvideni_cas TIME, p_navodila TEXT
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    UPDATE public.opravila o
    SET vrsta = p_vrsta, datum = p_datum, predvideni_cas = p_predvideni_cas, navodila = p_navodila
    FROM public.uporabniki u
    WHERE o.id = p_opravilo_id AND o.status = 'nacrtovano'
      AND u.id = auth.uid() AND u.vloga = 'vodja_lastnik';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Urejanje opravila ni dovoljeno ali pa opravilo ni več načrtovano.';
    END IF;
END;
$$;

CREATE FUNCTION public.oddaj_zahtevek(
    p_konj_id BIGINT, p_vrsta TEXT, p_datum DATE, p_predvideni_cas TIME, p_navodila TEXT
)
RETURNS BIGINT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    novo_id BIGINT;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.konji k
        JOIN public.uporabniki u ON u.id = k.lastnik_id
        WHERE k.id = p_konj_id AND u.id = auth.uid() AND u.vloga IN ('clan', 'trener_instruktor')
    ) THEN
        RAISE EXCEPTION 'Zahtevek lahko odda samo lastnik konja.';
    END IF;

    INSERT INTO public.zahtevki_opravil (konj_id, vrsta, datum, predvideni_cas, navodila, predlagatelj_id)
    VALUES (p_konj_id, p_vrsta, p_datum, p_predvideni_cas, p_navodila, auth.uid())
    RETURNING id INTO novo_id;
    RETURN novo_id;
END;
$$;

CREATE FUNCTION public.shrani_opombo_lastnika(p_opravilo_id BIGINT, p_opomba TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    UPDATE public.opravila o
    SET opomba_lastnika = p_opomba, opomba_ob = clock_timestamp()
    FROM public.konji k
    JOIN public.uporabniki u ON u.id = k.lastnik_id
    WHERE o.id = p_opravilo_id AND o.status = 'nacrtovano' AND k.id = o.konj_id
      AND u.id = auth.uid() AND u.vloga IN ('clan', 'trener_instruktor');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Opombo lahko spremeni le lastnik konja pri načrtovanem opravilu.';
    END IF;
END;
$$;

CREATE FUNCTION public.preklici_opravilo(p_opravilo_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    UPDATE public.opravila o
    SET status = 'preklicano', preklical_id = u.id, preklicano_ob = clock_timestamp()
    FROM public.uporabniki u, public.konji k
    WHERE o.id = p_opravilo_id AND o.status = 'nacrtovano' AND k.id = o.konj_id
      AND u.id = auth.uid()
      AND (u.vloga = 'vodja_lastnik'
           OR (u.vloga IN ('clan', 'trener_instruktor') AND k.lastnik_id = u.id));

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Preklic ni dovoljen ali pa opravilo ni več načrtovano.';
    END IF;
END;
$$;

CREATE FUNCTION public.zakljuci_opravilo(p_opravilo_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    UPDATE public.opravila o
    SET status = 'opravljeno', opravil_id = u.id, opravljeno_ob = clock_timestamp()
    FROM public.uporabniki u
    WHERE o.id = p_opravilo_id AND o.status = 'nacrtovano'
      AND u.id = auth.uid() AND u.vloga IN ('konjar', 'vodja_lastnik');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Izvedba ni dovoljena ali pa opravilo ni več načrtovano.';
    END IF;
END;
$$;

CREATE FUNCTION public.odloci_o_zahtevku(p_zahtevek_id BIGINT, p_potrdi BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    zahtevek public.zahtevki_opravil%ROWTYPE;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.uporabniki WHERE id = auth.uid() AND vloga = 'vodja_lastnik'
    ) THEN
        RAISE EXCEPTION 'O zahtevku lahko odloči samo vodja.';
    END IF;
    IF p_potrdi IS NULL THEN
        RAISE EXCEPTION 'Izberi potrditev ali zavrnitev.';
    END IF;

    -- Sočasna odločitev počaka na prvo in nato ponovno preveri status.
    SELECT * INTO zahtevek FROM public.zahtevki_opravil
    WHERE id = p_zahtevek_id AND status = 'caka_na_potrditev'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Zahtevek ne obstaja ali pa je že obravnavan.';
    END IF;

    IF p_potrdi THEN
        INSERT INTO public.opravila (
            konj_id, vrsta, datum, predvideni_cas, navodila, ustvaril_id, zahtevek_id
        ) VALUES (
            zahtevek.konj_id, zahtevek.vrsta, zahtevek.datum, zahtevek.predvideni_cas,
            zahtevek.navodila, auth.uid(), zahtevek.id
        );
    END IF;

    UPDATE public.zahtevki_opravil
    SET status = CASE WHEN p_potrdi THEN 'potrjeno' ELSE 'zavrnjeno' END,
        odlocil_id = auth.uid(), odloceno_ob = clock_timestamp()
    WHERE id = zahtevek.id;
END;
$$;

-- Za prikaz imen zadostujejo izvajalci vidnih opravil in predlagatelji za vodjo.
CREATE FUNCTION public.imena_pri_opravilih()
RETURNS TABLE (id UUID, ime TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT izvajalec.id, izvajalec.ime
    FROM public.opravila o
    JOIN public.konji k ON k.id = o.konj_id
    JOIN public.uporabniki izvajalec ON izvajalec.id = o.opravil_id
    JOIN public.uporabniki u ON u.id = auth.uid()
    WHERE u.vloga IN ('konjar', 'vodja_lastnik')
       OR (u.vloga IN ('clan', 'trener_instruktor') AND k.lastnik_id = u.id)
    UNION
    SELECT predlagatelj.id, predlagatelj.ime
    FROM public.zahtevki_opravil z
    JOIN public.uporabniki predlagatelj ON predlagatelj.id = z.predlagatelj_id
    JOIN public.uporabniki u ON u.id = auth.uid()
    WHERE u.vloga = 'vodja_lastnik';
$$;

REVOKE ALL ON FUNCTION
    public.ustvari_opravilo(BIGINT, TEXT, DATE, TIME, TEXT),
    public.uredi_opravilo(BIGINT, TEXT, DATE, TIME, TEXT),
    public.oddaj_zahtevek(BIGINT, TEXT, DATE, TIME, TEXT),
    public.shrani_opombo_lastnika(BIGINT, TEXT),
    public.preklici_opravilo(BIGINT),
    public.zakljuci_opravilo(BIGINT),
    public.odloci_o_zahtevku(BIGINT, BOOLEAN),
    public.imena_pri_opravilih()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.ustvari_opravilo(BIGINT, TEXT, DATE, TIME, TEXT),
    public.uredi_opravilo(BIGINT, TEXT, DATE, TIME, TEXT),
    public.oddaj_zahtevek(BIGINT, TEXT, DATE, TIME, TEXT),
    public.shrani_opombo_lastnika(BIGINT, TEXT),
    public.preklici_opravilo(BIGINT),
    public.zakljuci_opravilo(BIGINT),
    public.odloci_o_zahtevku(BIGINT, BOOLEAN),
    public.imena_pri_opravilih()
TO authenticated;
