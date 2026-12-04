
ALTER TABLE public.profiles 
ADD COLUMN company_name text NOT NULL DEFAULT '',
ADD COLUMN document_type text NOT NULL DEFAULT 'cpf',
ADD COLUMN document_number text NOT NULL DEFAULT '';

-- Update trigger to store new fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, company_name, document_type, document_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'document_type', 'cpf'),
    COALESCE(NEW.raw_user_meta_data->>'document_number', '')
  );
  RETURN NEW;
END;
$$;
