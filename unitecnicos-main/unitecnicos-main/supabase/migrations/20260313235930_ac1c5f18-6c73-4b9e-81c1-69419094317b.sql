CREATE POLICY "Users can view own licenses" ON public.licenses
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);