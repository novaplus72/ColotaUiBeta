export interface ColotaLocation {
  timestamp: string;
  normalizedLat?: number;
  normalizedLng?: number;
  lat?: string | number;
  latitude?: string | number;
  lon?: string | number;
  longitude?: string | number;
  battery?: string | number;
  acc?: string | number;
  accuracy?: string | number;
  spd?: string | number;
  speed?: string | number;
  alt?: string | number;
  altitude?: string | number;
  [key: string]: any;
}
