-- Pilots roster (used for vacation 10% rule)
CREATE TABLE public.pilots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  position text NOT NULL DEFAULT 'CPT', -- CPT / FO
  aircraft_type text NOT NULL DEFAULT 'A320', -- A320 / B737 / E190
  base text DEFAULT 'TAS',
  email text,
  vacation_days_total int NOT NULL DEFAULT 42,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pilots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view pilots" ON public.pilots FOR SELECT USING (true);
CREATE POLICY "Public can insert pilots" ON public.pilots FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update pilots" ON public.pilots FOR UPDATE USING (true);
CREATE POLICY "Public can delete pilots" ON public.pilots FOR DELETE USING (true);

-- Flight swap offers (E-Market tab 1)
CREATE TABLE public.flight_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_pilot_id uuid REFERENCES public.pilots(id) ON DELETE CASCADE,
  owner_name text NOT NULL,
  flight_number text NOT NULL,
  from_city text NOT NULL, -- IATA or city name
  from_iata text,
  to_city text NOT NULL,
  to_iata text,
  from_lat numeric,
  from_lng numeric,
  to_lat numeric,
  to_lng numeric,
  departure_at timestamptz NOT NULL,
  arrival_at timestamptz NOT NULL,
  flight_date date NOT NULL,
  aircraft_type text NOT NULL,
  status text NOT NULL DEFAULT 'active', -- active | taken | cancelled
  taken_by_pilot_id uuid REFERENCES public.pilots(id) ON DELETE SET NULL,
  taken_by_name text,
  taken_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.flight_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view flight_offers" ON public.flight_offers FOR SELECT USING (true);
CREATE POLICY "Public can insert flight_offers" ON public.flight_offers FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update flight_offers" ON public.flight_offers FOR UPDATE USING (true);
CREATE POLICY "Public can delete flight_offers" ON public.flight_offers FOR DELETE USING (true);

-- Vacation requests (E-Market tab 2)
CREATE TABLE public.vacation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pilot_id uuid REFERENCES public.pilots(id) ON DELETE CASCADE,
  pilot_name text NOT NULL,
  pilot_position text NOT NULL,
  pilot_aircraft_type text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  days_count int NOT NULL,
  is_main_part boolean NOT NULL DEFAULT false, -- основна (22 днів до 1 вересня)
  is_flexible boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vacation_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view vacation_requests" ON public.vacation_requests FOR SELECT USING (true);
CREATE POLICY "Public can insert vacation_requests" ON public.vacation_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update vacation_requests" ON public.vacation_requests FOR UPDATE USING (true);
CREATE POLICY "Public can delete vacation_requests" ON public.vacation_requests FOR DELETE USING (true);

CREATE TRIGGER trg_pilots_updated BEFORE UPDATE ON public.pilots
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_flight_offers_updated BEFORE UPDATE ON public.flight_offers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_vacation_requests_updated BEFORE UPDATE ON public.vacation_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed pilots (~30 for realistic 10% rule)
INSERT INTO public.pilots (full_name, position, aircraft_type, base, email, vacation_days_total) VALUES
('Іванов Олександр Петрович','CPT','A320','TAS','ivanov@centrum.air',42),
('Петренко Сергій Миколайович','CPT','A320','TAS','petrenko@centrum.air',42),
('Коваленко Андрій Юрійович','CPT','A320','TAS','kovalenko@centrum.air',42),
('Шевченко Дмитро Вікторович','CPT','A320','TAS','shevchenko@centrum.air',42),
('Бондаренко Роман Ігорович','CPT','A320','TAS','bondarenko@centrum.air',42),
('Мельник Олег Анатолійович','CPT','B737','TAS','melnyk@centrum.air',42),
('Кравчук Віктор Степанович','CPT','B737','TAS','kravchuk@centrum.air',42),
('Поліщук Максим Олегович','CPT','B737','TAS','polishchuk@centrum.air',42),
('Литвин Артем Сергійович','CPT','E190','TAS','lytvyn@centrum.air',42),
('Гончарук Назар Романович','CPT','E190','TAS','goncharuk@centrum.air',42),
('Сидоренко Богдан Васильович','FO','A320','TAS','sydorenko@centrum.air',42),
('Ткаченко Євген Олександрович','FO','A320','TAS','tkachenko@centrum.air',42),
('Романюк Владислав Петрович','FO','A320','TAS','romaniuk@centrum.air',42),
('Денисенко Юрій Михайлович','FO','A320','TAS','denysenko@centrum.air',42),
('Захарченко Ілля Анатолійович','FO','A320','TAS','zakharchenko@centrum.air',42),
('Мороз Антон Вікторович','FO','A320','TAS','moroz@centrum.air',42),
('Павленко Кирило Олегович','FO','B737','TAS','pavlenko@centrum.air',42),
('Савченко Ярослав Дмитрович','FO','B737','TAS','savchenko@centrum.air',42),
('Орлов Вадим Сергійович','FO','B737','TAS','orlov@centrum.air',42),
('Лисенко Тарас Іванович','FO','B737','TAS','lysenko@centrum.air',42),
('Бойко Микита Романович','FO','E190','TAS','boyko@centrum.air',42),
('Гриценко Олексій Петрович','FO','E190','TAS','grytsenko@centrum.air',42),
('Чорний Станіслав Юрійович','FO','E190','TAS','chornyi@centrum.air',42),
('Біленький Едуард Миколайович','CPT','A320','TAS','bilenkyi@centrum.air',42),
('Зеленський Михайло Васильович','FO','A320','TAS','zelenskyi@centrum.air',42),
('Кузьменко Данило Олександрович','FO','A320','TAS','kuzmenko@centrum.air',42),
('Сорока Володимир Дмитрович','CPT','A320','TAS','soroka@centrum.air',42),
('Демченко Олег Романович','FO','B737','TAS','demchenko@centrum.air',42),
('Карпенко Юрій Іванович','CPT','B737','TAS','karpenko@centrum.air',42),
('Назаренко Антон Сергійович','FO','E190','TAS','nazarenko@centrum.air',42);