
ALTER TABLE public.profiles ADD COLUMN approved boolean NOT NULL DEFAULT false;

-- Auto-approve admin accounts
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, company_name, document_type, document_number, approved)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'document_type', 'cpf'),
    COALESCE(NEW.raw_user_meta_data->>'document_number', ''),
    CASE WHEN NEW.email = 'leopradopa@gmail.com' THEN true ELSE false END
  );
  RETURN NEW;
END;
$$;

-- Auto-approve existing admin accounts
UPDATE public.profiles SET approved = true WHERE id IN (SELECT user_id FROM public.user_roles WHERE role = 'admin');
