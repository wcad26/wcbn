CREATE OR REPLACE FUNCTION public.wcbn_login_email_for_phone(_phone text)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  matched_email text;
  match_count integer;
BEGIN
  WITH normalized_input AS (
    SELECT CASE
      WHEN regexp_replace(COALESCE(_phone, ''), '\D', '', 'g') LIKE '00%'
        THEN substring(regexp_replace(COALESCE(_phone, ''), '\D', '', 'g') FROM 3)
      ELSE regexp_replace(COALESCE(_phone, ''), '\D', '', 'g')
    END AS digits
  ), profile_phones AS (
    SELECT
      nullif(btrim(p.email), '') AS email,
      CASE
        WHEN regexp_replace(COALESCE(p.phone, ''), '\D', '', 'g') LIKE '00%'
          THEN substring(regexp_replace(COALESCE(p.phone, ''), '\D', '', 'g') FROM 3)
        ELSE regexp_replace(COALESCE(p.phone, ''), '\D', '', 'g')
      END AS digits
    FROM public.profiles p
    WHERE nullif(btrim(p.email), '') IS NOT NULL
      AND nullif(btrim(p.phone), '') IS NOT NULL
  ), matches AS (
    SELECT DISTINCT pp.email
    FROM profile_phones pp
    CROSS JOIN normalized_input ni
    WHERE length(ni.digits) BETWEEN 7 AND 15
      AND (
        pp.digits = ni.digits
        OR (
          length(pp.digits) >= 9
          AND length(ni.digits) >= 9
          AND right(pp.digits, 9) = right(ni.digits, 9)
        )
      )
  )
  SELECT count(*), min(matches.email)
  INTO match_count, matched_email
  FROM matches;

  IF match_count = 1 THEN
    RETURN matched_email;
  END IF;

  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.wcbn_login_email_for_phone(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wcbn_login_email_for_phone(text) TO service_role;