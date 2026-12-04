-- Permitir que administradores atualizem registros de atendimento (edição e desativação)
DROP POLICY IF EXISTS "Admin can update records" ON public.service_records;

CREATE POLICY "Admin can update records"
ON public.service_records
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));