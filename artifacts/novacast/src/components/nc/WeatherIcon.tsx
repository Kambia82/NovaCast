import { Sun, Moon, CloudSun, CloudMoon, Cloud, CloudRain, CloudDrizzle, CloudLightning, CloudSnow, CloudFog } from 'lucide-react';

/** Icon for an OpenWeatherMap condition id (https://openweathermap.org/weather-conditions). */
export default function WeatherIcon({ id, night = false, className = 'w-5 h-5' }: { id: number | null | undefined; night?: boolean; className?: string }) {
  const code = id ?? 800;
  if (code >= 200 && code < 300) return <CloudLightning className={`${className} text-nc-amber`} />;
  if (code >= 300 && code < 400) return <CloudDrizzle className={`${className} text-nc-sky`} />;
  if (code >= 500 && code < 600) return <CloudRain className={`${className} text-nc-sky`} />;
  if (code >= 600 && code < 700) return <CloudSnow className={`${className} text-nc-text`} />;
  if (code >= 700 && code < 800) return <CloudFog className={`${className} text-nc-text-2`} />;
  if (code === 800) return night ? <Moon className={`${className} text-nc-text-2`} /> : <Sun className={`${className} text-nc-amber`} />;
  if (code <= 802) return night ? <CloudMoon className={`${className} text-nc-text-2`} /> : <CloudSun className={`${className} text-nc-amber`} />;
  return <Cloud className={`${className} text-nc-text-2`} />;
}

/** Same mapping for the app's sky enum when only that is known. */
export function skyToOwmId(sky: string | null | undefined): number | null {
  switch (sky) {
    case 'sunny': return 800;
    case 'partly': return 802;
    case 'overcast': return 804;
    case 'rainy': return 500;
    default: return null;
  }
}
