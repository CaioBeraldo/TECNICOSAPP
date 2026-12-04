
ALTER TABLE public.print_tests ADD COLUMN category text NOT NULL DEFAULT 'color';
ALTER TABLE public.print_tests ALTER COLUMN manufacturer_id DROP NOT NULL;
