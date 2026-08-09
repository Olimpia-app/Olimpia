REVOKE ALL ON FUNCTION public.email_for_username(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.email_for_username(text) FROM anon;
REVOKE ALL ON FUNCTION public.email_for_username(text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.email_for_username(text) TO service_role;