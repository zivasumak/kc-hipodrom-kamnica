-- Začetna shema eKCKamnica za prazno okolje Supabase z obstoječo tabelo auth.users.
-- V projektu, kjer ti objekti že obstajajo, te migracije ne izvajamo ponovno.

-- 1. Uporabniški profili in registracija
CREATE TABLE public.uporabniki (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    ime TEXT NOT NULL DEFAULT '',
    vloga TEXT NOT NULL DEFAULT 'clan'
        CHECK (vloga IN ('clan', 'trener_instruktor', 'konjar', 'vodja_lastnik')),
    vidna_prisotnost BOOLEAN NOT NULL DEFAULT FALSE
);

ALTER TABLE public.uporabniki ENABLE ROW LEVEL SECURITY;

-- RLS omeji urejanje na lastno vrstico, GRANT pa na ime in vidnost prisotnosti.
REVOKE ALL ON public.uporabniki FROM PUBLIC, anon, authenticated;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.uporabniki FROM service_role;
GRANT SELECT ON public.uporabniki TO authenticated;
GRANT UPDATE (ime, vidna_prisotnost)
    ON public.uporabniki TO authenticated;

CREATE POLICY "Pregled lastnega profila"
ON public.uporabniki FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = id);

CREATE POLICY "Urejanje lastnega profila"
ON public.uporabniki FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = id)
WITH CHECK ((SELECT auth.uid()) = id);

-- Ob registraciji se vloga in vidnost določita s privzetima vrednostma profila.
CREATE FUNCTION public.ustvari_profil_uporabnika()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.uporabniki (id, ime)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
    );
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.ustvari_profil_uporabnika()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER po_registraciji_uporabnika
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.ustvari_profil_uporabnika();

-- 2. Objekti
CREATE TABLE public.objekti (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ime TEXT NOT NULL,
    vrsta TEXT NOT NULL,
    kapaciteta INTEGER NOT NULL CHECK (kapaciteta > 0),
    pozicija_x NUMERIC,
    pozicija_y NUMERIC
);

ALTER TABLE public.objekti ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.objekti FROM PUBLIC, anon, authenticated;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.objekti FROM service_role;
GRANT SELECT, INSERT, UPDATE ON public.objekti TO authenticated;

-- Vsi prijavljeni vidijo objekte. Dodaja in ureja jih lahko le vodja.
CREATE POLICY "Pregled objektov"
ON public.objekti FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Dodajanje objektov"
ON public.objekti FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.uporabniki
        WHERE id = (SELECT auth.uid())
          AND vloga = 'vodja_lastnik'
    )
);

CREATE POLICY "Urejanje objektov"
ON public.objekti FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.uporabniki
        WHERE id = (SELECT auth.uid())
          AND vloga = 'vodja_lastnik'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.uporabniki
        WHERE id = (SELECT auth.uid())
          AND vloga = 'vodja_lastnik'
    )
);

-- 3. Dnevni načrti
CREATE TABLE public.dnevni_nacrti (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uporabnik_id UUID NOT NULL
        REFERENCES public.uporabniki(id) ON DELETE CASCADE,
    datum DATE NOT NULL,
    predvideni_prihod TIME NOT NULL,
    predvideni_odhod TIME NOT NULL,

    CHECK (predvideni_odhod > predvideni_prihod),

    UNIQUE (uporabnik_id, datum)
);

ALTER TABLE public.dnevni_nacrti ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.dnevni_nacrti FROM PUBLIC, anon, authenticated;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.dnevni_nacrti FROM service_role;
GRANT SELECT, INSERT, UPDATE, DELETE
ON public.dnevni_nacrti TO authenticated;

-- Član in trener upravljata vsak svoje načrte.
CREATE POLICY "Upravljanje lastnih nacrtov"
ON public.dnevni_nacrti
FOR ALL
TO authenticated
USING (
    uporabnik_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.uporabniki
        WHERE id = (SELECT auth.uid())
        AND vloga IN ('clan', 'trener_instruktor')
    )
)
WITH CHECK (
    uporabnik_id = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1 FROM public.uporabniki
        WHERE id = (SELECT auth.uid())
        AND vloga IN ('clan', 'trener_instruktor')
    )
);

-- 4. Napovedi uporabe objektov
CREATE TABLE public.napovedi_uporabe (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    dnevni_nacrt_id BIGINT NOT NULL
        REFERENCES public.dnevni_nacrti(id) ON DELETE CASCADE,

    objekt_id BIGINT NOT NULL
        REFERENCES public.objekti(id) ON DELETE RESTRICT,

    zacetek TIME NOT NULL,
    konec TIME NOT NULL,

    CHECK (konec > zacetek)
);

ALTER TABLE public.napovedi_uporabe ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.napovedi_uporabe
FROM PUBLIC, anon, authenticated;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.napovedi_uporabe FROM service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.napovedi_uporabe TO authenticated;

-- Lastništvo napovedi se preveri prek dnevnega načrta.
CREATE POLICY "Upravljanje lastnih napovedi"
ON public.napovedi_uporabe
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.dnevni_nacrti
        WHERE id = dnevni_nacrt_id
          AND uporabnik_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.dnevni_nacrti
        WHERE id = dnevni_nacrt_id
          AND uporabnik_id = (SELECT auth.uid())
    )
);

-- 5. Organizirani termini
CREATE TABLE public.organizirani_termini (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vrsta TEXT NOT NULL
        CHECK (vrsta IN ('trening', 'jahalna_sola')),
    datum DATE NOT NULL,
    zacetek TIME NOT NULL,
    konec TIME NOT NULL,
    objekt_id BIGINT NOT NULL
        REFERENCES public.objekti(id) ON DELETE RESTRICT,
    trener_id UUID NOT NULL
        REFERENCES public.uporabniki(id) ON DELETE RESTRICT,
    ekskluzivno BOOLEAN NOT NULL DEFAULT FALSE,
    stevilo_udelezencev INTEGER
        CHECK (stevilo_udelezencev > 0),

    CHECK (konec > zacetek)
);

ALTER TABLE public.organizirani_termini
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.organizirani_termini
FROM PUBLIC, anon, authenticated;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.organizirani_termini FROM service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.organizirani_termini TO authenticated;

CREATE POLICY "Pregled terminov"
ON public.organizirani_termini
FOR SELECT TO authenticated
USING (true);

-- Trener upravlja svoje termine, vodja pa vse.
CREATE POLICY "Upravljanje terminov"
ON public.organizirani_termini
FOR ALL TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.uporabniki u
        WHERE u.id = (SELECT auth.uid())
        AND (
            u.vloga = 'vodja_lastnik'
            OR (
                u.vloga = 'trener_instruktor'
                AND trener_id = (SELECT auth.uid())
            )
        )
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.uporabniki u
        WHERE u.id = (SELECT auth.uid())
        AND (
            u.vloga = 'vodja_lastnik'
            OR (
                u.vloga = 'trener_instruktor'
                AND trener_id = (SELECT auth.uid())
            )
        )
    )
);

-- 6. Pregled zasedenosti
-- Za vsak objekt in polurni interval se vrne skupna napoved brez imen uporabnikov.
CREATE OR REPLACE FUNCTION public.pregled_zasedenosti(p_datum DATE)
RETURNS TABLE (
    objekt_id BIGINT,
    zacetek TIME,
    konec TIME,
    napovedano BIGINT,
    kapaciteta INTEGER,
    rezervirano_za TEXT,
    neznano_stevilo BOOLEAN,
    presezena_kapaciteta BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    WITH intervali AS (
        -- 48 polurnih intervalov v dnevu
        SELECT
            p_datum::timestamp
                + n * INTERVAL '30 minutes' AS od_casa,
            p_datum::timestamp
                + (n + 1) * INTERVAL '30 minutes' AS do_casa
        FROM pg_catalog.generate_series(0, 47) AS g(n)
    )

    SELECT
        o.id,
        i.od_casa::time,
        i.do_casa::time,

        (n.stevilo + t.stevilo)::bigint AS napovedano,
        o.kapaciteta,
        t.rezervirano_za,
        t.neznano_stevilo,

        (n.stevilo + t.stevilo) > o.kapaciteta

    FROM public.objekti o
    CROSS JOIN intervali i

    -- Napovedi clanov
    CROSS JOIN LATERAL (
        SELECT COUNT(DISTINCT dn.uporabnik_id) AS stevilo
        FROM public.napovedi_uporabe nu
        JOIN public.dnevni_nacrti dn
            ON dn.id = nu.dnevni_nacrt_id
        WHERE nu.objekt_id = o.id
          AND dn.datum = p_datum
          AND dn.datum + nu.zacetek < i.do_casa
          AND dn.datum + nu.konec > i.od_casa
    ) n

    -- Organizirani termini
    CROSS JOIN LATERAL (
        SELECT
            COALESCE(
                SUM(ot.stevilo_udelezencev)
                    FILTER (WHERE NOT ot.ekskluzivno),
                0
            ) AS stevilo,

            MIN(ot.vrsta)
                FILTER (WHERE ot.ekskluzivno)
                AS rezervirano_za,

            COALESCE(
                BOOL_OR(
                    NOT ot.ekskluzivno
                    AND ot.stevilo_udelezencev IS NULL
                ),
                FALSE
            ) AS neznano_stevilo

        FROM public.organizirani_termini ot
        WHERE ot.objekt_id = o.id
          AND ot.datum = p_datum
          AND ot.datum + ot.zacetek < i.do_casa
          AND ot.datum + ot.konec > i.od_casa
    ) t

    -- Funkcijo lahko uporabljajo samo prijavljeni
    WHERE (SELECT auth.uid()) IS NOT NULL
      AND p_datum IS NOT NULL

    ORDER BY o.id, i.od_casa;
$$;

REVOKE ALL ON FUNCTION public.pregled_zasedenosti(DATE)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.pregled_zasedenosti(DATE)
TO authenticated;

-- 7. Preverjanje konfliktov terminov
-- Prekrivanje na istem objektu je dovoljeno le za dva neekskluzivna termina.
CREATE FUNCTION public.preveri_konflikt_termina()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Preprecimo socasno dodajanje konfliktnih terminov
    PERFORM 1
    FROM public.objekti
    WHERE id = NEW.objekt_id
    FOR UPDATE;

    -- Preverimo prekrivanje terminov istega objekta
    IF EXISTS (
        SELECT 1
        FROM public.organizirani_termini t
        WHERE t.objekt_id = NEW.objekt_id
          AND t.datum = NEW.datum
          AND t.id <> NEW.id
          AND t.zacetek < NEW.konec
          AND t.konec > NEW.zacetek
          AND (t.ekskluzivno OR NEW.ekskluzivno)
    ) THEN
        RAISE EXCEPTION
            'Termin je v konfliktu z ekskluzivno rezervacijo objekta.';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.preveri_konflikt_termina()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER preverjanje_konflikta_termina
BEFORE INSERT OR UPDATE OF
    objekt_id, datum, zacetek, konec, ekskluzivno
ON public.organizirani_termini
FOR EACH ROW
EXECUTE FUNCTION public.preveri_konflikt_termina();
