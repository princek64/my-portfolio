import {
  LuCloud,
  LuCloudDrizzle,
  LuCloudFog,
  LuCloudHail,
  LuCloudLightning,
  LuCloudMoon,
  LuCloudMoonRain,
  LuCloudRain,
  LuCloudSun,
  LuCloudSunRain,
  LuMoon,
  LuSnowflake,
  LuSun,
} from "react-icons/lu";
import type { WeatherKind } from "app/lib/weather";

/**
 * The icon for each kind of weather, from the Lucide set (the site's line icons).
 * Day and night differ only where the sun or moon shows. Showers come and go, so
 * they get the sun or moon with rain, and steady rain gets the plain rain cloud.
 */
export function WeatherIcon({ kind, isDay, className }: { kind: WeatherKind; isDay: boolean; className?: string }) {
  switch (kind) {
    case "clear":
      return isDay ? <LuSun className={className} aria-hidden="true" /> : <LuMoon className={className} aria-hidden="true" />;
    case "partly":
      return isDay ? <LuCloudSun className={className} aria-hidden="true" /> : <LuCloudMoon className={className} aria-hidden="true" />;
    case "cloudy":
      return <LuCloud className={className} aria-hidden="true" />;
    case "fog":
      return <LuCloudFog className={className} aria-hidden="true" />;
    case "drizzle":
      return <LuCloudDrizzle className={className} aria-hidden="true" />;
    case "rain":
    case "heavy-rain":
      return <LuCloudRain className={className} aria-hidden="true" />;
    case "showers":
      return isDay ? <LuCloudSunRain className={className} aria-hidden="true" /> : <LuCloudMoonRain className={className} aria-hidden="true" />;
    case "sleet":
      return <LuCloudHail className={className} aria-hidden="true" />;
    case "snow":
      // A snowflake on its own: a cloud with dots looks too like drizzle or sleet at this size.
      return <LuSnowflake className={className} aria-hidden="true" />;
    case "storm":
      return <LuCloudLightning className={className} aria-hidden="true" />;
  }
}
