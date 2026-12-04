CREATE UNIQUE INDEX IF NOT EXISTS licenses_one_active_per_user_idx
ON public.licenses (user_id)
WHERE status = 'active';