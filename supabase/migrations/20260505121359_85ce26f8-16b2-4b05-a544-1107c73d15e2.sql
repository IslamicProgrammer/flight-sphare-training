
CREATE TABLE public.kpi_flights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  tab_number text,
  position text,
  departure_date date,
  departure_time text,
  arrival_date date,
  arrival_time text,
  flight_number text,
  aircraft_type text,
  port_departure text,
  port_arrival text,
  flight_hours text,
  night_hours text,
  work_hours text,
  role text,
  duty text,
  kvs_sbe text,
  crew_category text NOT NULL DEFAULT 'pilot', -- 'pilot' | 'cabin'
  imported_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_kpi_flights_full_name ON public.kpi_flights(full_name);
CREATE INDEX idx_kpi_flights_category ON public.kpi_flights(crew_category);
CREATE INDEX idx_kpi_flights_route ON public.kpi_flights(port_departure, port_arrival);

ALTER TABLE public.kpi_flights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view kpi_flights" ON public.kpi_flights FOR SELECT USING (true);
CREATE POLICY "Public can insert kpi_flights" ON public.kpi_flights FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update kpi_flights" ON public.kpi_flights FOR UPDATE USING (true);
CREATE POLICY "Public can delete kpi_flights" ON public.kpi_flights FOR DELETE USING (true);
