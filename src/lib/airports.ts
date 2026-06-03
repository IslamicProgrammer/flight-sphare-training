// Airport coordinates for gamified map (lat/lng) — covers Centrum Air typical destinations
export interface Airport {
  iata: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
}

export const AIRPORTS: Airport[] = [
  { iata: 'TAS', city: 'Ташкент', country: 'Узбекистан', lat: 41.2579, lng: 69.2814 },
  { iata: 'SKD', city: 'Самарканд', country: 'Узбекистан', lat: 39.7005, lng: 66.9838 },
  { iata: 'BHK', city: 'Бухара', country: 'Узбекистан', lat: 39.7750, lng: 64.4831 },
  { iata: 'NMA', city: 'Наманган', country: 'Узбекистан', lat: 40.9846, lng: 71.5567 },
  { iata: 'IST', city: 'Стамбул', country: 'Туреччина', lat: 41.2753, lng: 28.7519 },
  { iata: 'DXB', city: 'Дубай', country: 'ОАЕ', lat: 25.2532, lng: 55.3657 },
  { iata: 'SHJ', city: 'Шарджа', country: 'ОАЕ', lat: 25.3286, lng: 55.5172 },
  { iata: 'DEL', city: 'Делі', country: 'Індія', lat: 28.5562, lng: 77.1000 },
  { iata: 'BOM', city: 'Мумбаї', country: 'Індія', lat: 19.0896, lng: 72.8656 },
  { iata: 'FRA', city: 'Франкфурт', country: 'Німеччина', lat: 50.0379, lng: 8.5622 },
  { iata: 'CDG', city: 'Париж', country: 'Франція', lat: 49.0097, lng: 2.5479 },
  { iata: 'LHR', city: 'Лондон', country: 'Велика Британія', lat: 51.4700, lng: -0.4543 },
  { iata: 'JFK', city: 'Нью-Йорк', country: 'США', lat: 40.6413, lng: -73.7781 },
  { iata: 'PEK', city: 'Пекін', country: 'Китай', lat: 40.0801, lng: 116.5846 },
  { iata: 'ICN', city: 'Сеул', country: 'Південна Корея', lat: 37.4602, lng: 126.4407 },
  { iata: 'SVO', city: 'Москва', country: 'Росія', lat: 55.9726, lng: 37.4146 },
  { iata: 'KBP', city: 'Київ', country: 'Україна', lat: 50.3450, lng: 30.8947 },
  { iata: 'ALA', city: 'Алмати', country: 'Казахстан', lat: 43.3521, lng: 77.0405 },
  { iata: 'TBS', city: 'Тбілісі', country: 'Грузія', lat: 41.6692, lng: 44.9547 },
  { iata: 'BKK', city: 'Бангкок', country: 'Таїланд', lat: 13.6900, lng: 100.7501 },
  { iata: 'KUL', city: 'Куала-Лумпур', country: 'Малайзія', lat: 2.7456, lng: 101.7099 },
  { iata: 'DOH', city: 'Доха', country: 'Катар', lat: 25.2731, lng: 51.6080 },
];

export const findAirport = (iata: string) => AIRPORTS.find(a => a.iata === iata);

// Mercator-like projection from lat/lng to SVG % coords (world map 0-100)
export const projectToMap = (lat: number, lng: number) => {
  const x = ((lng + 180) / 360) * 100;
  const y = ((90 - lat) / 180) * 100;
  return { x, y };
};
