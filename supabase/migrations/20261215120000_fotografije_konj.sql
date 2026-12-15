INSERT INTO storage.buckets (id, name, public, allowed_mime_types)
VALUES ('fotografije-konj', 'fotografije-konj', false,
        ARRAY['image/jpeg', 'image/png', 'image/webp']);

-- Vsak konj ima eno pot. Vidnost vrstice že omejuje RLS tabele konji.
CREATE POLICY "Pregled fotografij konj"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'fotografije-konj'
    AND EXISTS (
        SELECT 1 FROM public.konji k
        WHERE name = k.id::text || '/fotografija'
    )
);

CREATE POLICY "Dodajanje fotografij konj"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'fotografije-konj'
    AND EXISTS (
        SELECT 1 FROM public.konji k
        JOIN public.uporabniki u ON u.id = (SELECT auth.uid())
        WHERE name = k.id::text || '/fotografija'
          AND (
              (u.vloga IN ('clan', 'trener_instruktor') AND k.lastnik_id = u.id)
              OR (u.vloga = 'vodja_lastnik' AND k.lastnik_id IS NULL)
          )
    )
);

-- Isti pogoj velja za staro in novo pot (privzeti WITH CHECK).
CREATE POLICY "Zamenjava fotografij konj"
ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id = 'fotografije-konj'
    AND EXISTS (
        SELECT 1 FROM public.konji k
        JOIN public.uporabniki u ON u.id = (SELECT auth.uid())
        WHERE name = k.id::text || '/fotografija'
          AND (
              (u.vloga IN ('clan', 'trener_instruktor') AND k.lastnik_id = u.id)
              OR (u.vloga = 'vodja_lastnik' AND k.lastnik_id IS NULL)
          )
    )
);
