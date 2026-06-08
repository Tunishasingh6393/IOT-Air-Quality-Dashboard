export interface SensorData {
  timestamp: string;
  co2: number;       // ppm (from MQ135)
  co: number;        // ppm (from MQ2 / secondary MQ135 calibration)
  pm25: number;      // ug/m3 (from SDS011)
  pm10: number;      // ug/m3 (from SDS011)
  temperature: number; // °C (from DHT22)
  humidity: number;    // % (from DHT22)
  aqi: number;
  category: AirQualityCategory;
  smokeAlert: boolean;
}

export type AirQualityCategory = 'Good' | 'Moderate' | 'Unhealthy' | 'Poor' | 'Hazardous';

export interface InterviewQuestion {
  id: number;
  question: string;
  answer: string;
  category: string;
}

export interface CircuitPinConnection {
  component: string;
  esp32Pin: string;
  sensorPin: string;
  description: string;
  voltage: string;
}
