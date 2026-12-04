
-- Manufacturers table
CREATE TABLE public.manufacturers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.manufacturers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public access manufacturers" ON public.manufacturers FOR ALL USING (true) WITH CHECK (true);

-- Printer models table
CREATE TABLE public.printer_models (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  manufacturer_id UUID NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.printer_models ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public access printer_models" ON public.printer_models FOR ALL USING (true) WITH CHECK (true);

-- Service records table
CREATE TABLE public.service_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  manufacturer_name TEXT NOT NULL,
  model_name TEXT NOT NULL,
  problem TEXT NOT NULL DEFAULT '',
  solution TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  photos TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.service_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public access service_records" ON public.service_records FOR ALL USING (true) WITH CHECK (true);

-- Seed default manufacturers and models
INSERT INTO public.manufacturers (id, name) VALUES
  (gen_random_uuid(), 'Ricoh'),
  (gen_random_uuid(), 'Brother'),
  (gen_random_uuid(), 'HP'),
  (gen_random_uuid(), 'Canon'),
  (gen_random_uuid(), 'Samsung'),
  (gen_random_uuid(), 'OKI'),
  (gen_random_uuid(), 'Konica Minolta'),
  (gen_random_uuid(), 'Epson');

-- Seed models for each manufacturer
DO $$
DECLARE
  v_id UUID;
BEGIN
  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'Ricoh';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES
    (v_id, 'SP3710DN'), (v_id, 'SP3710SF'), (v_id, 'P311'), (v_id, 'SP3510SF'), (v_id, 'SP3510DN');

  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'Brother';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES
    (v_id, 'DCP5652'), (v_id, 'DCC8157');

  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'HP';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES
    (v_id, 'Pro MFP 4103FDW'), (v_id, 'Pro 4003DW'), (v_id, 'Pro M428FDW'),
    (v_id, 'E42540F'), (v_id, 'E50145DN'), (v_id, 'E52645DN'), (v_id, 'M432'), (v_id, 'M408');

  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'Canon';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES (v_id, 'IR1643IF');

  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'Samsung';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES
    (v_id, 'SL-M4020'), (v_id, 'SL-M4070FR'), (v_id, 'SL-M4080FX');

  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'OKI';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES
    (v_id, 'ES4172LP MFP'), (v_id, 'ES5112'), (v_id, 'MB491+'), (v_id, 'MB431'),
    (v_id, 'ES6405N'), (v_id, 'ES8473MFP'), (v_id, 'C711'), (v_id, 'C911');

  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'Konica Minolta';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES
    (v_id, 'BIZHUB C226'), (v_id, 'BIZHUB 227 Mono'), (v_id, 'BIZHUB C227'),
    (v_id, 'BIZHUB C300i'), (v_id, 'BIZHUB C308'), (v_id, 'BIZHUB C368'),
    (v_id, 'BIZHUB C454'), (v_id, 'BIZHUB C558'), (v_id, 'BIZHUB C658');

  SELECT id INTO v_id FROM public.manufacturers WHERE name = 'Epson';
  INSERT INTO public.printer_models (manufacturer_id, name) VALUES
    (v_id, 'L1250'), (v_id, 'L3110'), (v_id, 'L3210'), (v_id, 'L3250'), (v_id, 'L14150'), (v_id, 'WF-C5810');
END $$;
