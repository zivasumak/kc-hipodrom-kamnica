-- S preimenovanjem ohranimo tudi vse zapise, ki jih ni mogoče razdeliti.
ALTER TABLE public.konji RENAME COLUMN pasma_letnica TO pasma;
ALTER TABLE public.konji ADD COLUMN letnica_rojstva INTEGER
    CHECK (letnica_rojstva BETWEEN 1000 AND EXTRACT(YEAR FROM CURRENT_DATE));

-- Sprejmemo samostojno letnico ali pasmo brez številk z letnico na koncu.
-- Zapis »Lipicanec (2011)« za razčlenjevanje poenotimo v »Lipicanec · 2011«.
WITH razdeljeni AS (
    SELECT id, regexp_match(
        regexp_replace(trim(pasma), '\s*\(([1-9][0-9]{3})\)$', ' · \1'),
        '^(?:([[:alpha:]][[:alpha:] .''-]*?)(?:\s*[·,;/–-]\s*|\s+))?([1-9][0-9]{3})$'
    ) AS deli
    FROM public.konji
)
UPDATE public.konji k
SET pasma = trim(r.deli[1]), letnica_rojstva = r.deli[2]::integer
FROM razdeljeni r
WHERE k.id = r.id AND r.deli[2]::integer <= EXTRACT(YEAR FROM CURRENT_DATE);

-- Hlev A ima trenutno deset boksov. Enoličnost ostane v veljavi.
UPDATE public.konji SET boks = NULL WHERE boks NOT BETWEEN 1 AND 10;
ALTER TABLE public.konji
    DROP CONSTRAINT konji_boks_check,
    ADD CONSTRAINT konji_boks_check CHECK (boks BETWEEN 1 AND 10);

GRANT UPDATE (pasma, letnica_rojstva) ON public.konji TO authenticated;
