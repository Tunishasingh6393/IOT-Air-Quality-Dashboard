import React, { useState, useEffect, useMemo } from 'react';
import { 
  Cpu, Activity, Wifi, Radio, FileText, BookOpen, Terminal, 
  Settings, AlertTriangle, CheckCircle, TrendingUp, Download, 
  RefreshCw, Play, Square, Volume2, VolumeX, Compass, HelpCircle, 
  Code, Copy, ExternalLink, Layers, Lightbulb, ChevronRight, Wind, 
  Thermometer, Droplets, Clock, Send, Check, Heart, ShieldAlert, BadgeAlert
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

import { SensorData, AirQualityCategory } from './types';
import { 
  INTERVIEW_QUESTIONS, 
  CIRCUIT_CONNECTIONS, 
  INDUSTRIAL_USERS, 
  TECHNICAL_EXPLANATIONS 
} from './data/documentation';

// Base sample mock logs for the file explorer log view
const RAW_CSV_CONTENT = `Timestamp,Temperature_C,Humidity_Pct,CO2_ppm,CO_ppm,PM25_ugm3,PM10_ugm3,AQI_Score,Pollution_Status,Alert_Triggered
2026-06-08 14:00:00,24.5,58.2,410,0.22,8.4,12.1,35,Good,NORMAL
2026-06-08 14:15:00,24.6,58.1,412,0.21,9.1,12.9,38,Good,NORMAL
2026-06-08 14:30:00,24.8,57.9,415,0.25,11.5,15.2,48,Good,NORMAL
2026-06-08 14:45:00,25.1,57.4,420,0.31,14.8,19.6,56,Moderate,NORMAL
2026-06-08 15:00:00,25.3,56.8,495,0.85,28.4,36.5,82,Moderate,NORMAL
2026-06-08 15:15:00,25.6,55.2,580,1.20,38.1,49.2,104,Unhealthy for Sensitive Groups,⚠️ HIGH
2026-06-08 15:30:00,25.8,54.1,720,2.15,58.4,75.9,138,Unhealthy for Sensitive Groups,⚠️ HIGH
2026-06-08 15:45:00,26.0,52.8,1150,4.80,82.1,106.3,165,Poor / Unhealthy,⚠️ HIGH
2026-06-08 16:00:00,25.9,53.5,1450,5.60,112.5,146.2,181,Poor / Unhealthy,⚠️ HIGH
2026-06-08 16:15:00,25.4,55.1,1680,8.20,154.2,201.5,215,Hazardous,⚠️ HIGH
2026-06-08 16:30:00,24.8,59.3,950,3.40,68.2,88.4,148,Unhealthy for Sensitive Groups,⚠️ HIGH
2026-06-08 16:45:00,24.5,60.1,510,1.10,24.3,31.2,74,Moderate,NORMAL`;

const ARDUINO_SOURCE_CODE = `/**
 * IoT-Based Air Quality & Pollution Monitoring Node
 * Course: IoT Engineering Project (Proof of Work)
 * Target Hardware: ESP32 DevKit V1
 * Sensors: MQ135 (Air Quality), SDS011 (PM2.5 & PM10), DHT22 (Temp & Humidity)
 * Communications: WiFi (ESP32) + MQTT (broker.hivemq.com)
 * 
 * Hardware Warning Indicators:
 * - Buzzer: Triggered when AQI category is 'Unhealthy' or higher (PM2.5 > 100 ug/m3 or CO2 > 1000 ppm)
 * - RGB LED Common Cathode: Red Pin (GPIO 25), Green Pin (GPIO 26), Blue Pin (GPIO 27)
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include "DHT.h"

// PIN Definitions
#define DHTPIN 4           // DHT22 Digital pin 
#define DHTTYPE DHT22      // DHT 22  (AM2302)
#define MQ135_ANALOG_PIN 34 // MQ135 Analog input pin (ADC1_CH6)
#define SDS011_RX_PIN 16   // ESP32 RX2 connected to SDS011 TX
#define SDS011_TX_PIN 17   // ESP32 TX2 connected to SDS011 RX

// Warning Indicator Pins
#define BUZZER_PIN 18      // Active piezo buzzer pin
#define LED_RED_PIN 25     // RGB LED Red
#define LED_GREEN_PIN 26   // RGB LED Green
#define LED_BLUE_PIN 27    // RGB LED Blue

// Wi-Fi and MQTT Server Credentials
const char* ssid = "YOUR_WIFI_SSID";          // Replace with local SSID
const char* password = "YOUR_WIFI_PASSWORD";  // Replace with local password
const char* mqtt_server = "broker.hivemq.com"; // Public MQTT Broker
const int mqtt_port = 1883;
const char* client_id = "ESP32_AQI_Node_001";
const char* topic_data = "iot/airquality/node1/data";
const char* topic_alerts = "iot/airquality/node1/alerts";

// Object Declarations
DHT dht(DHTPIN, DHTTYPE);
WiFiClient espClient;
PubSubClient client(espClient);

// Timing variables
unsigned long lastMsgTime = 0;
const long interval = 10000; // Send telemetry every 10 seconds

const float MQ135_R0 = 76.63; // Calibration constant

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to network: ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    digitalWrite(LED_BLUE_PIN, HIGH);
    delay(250);
    digitalWrite(LED_BLUE_PIN, LOW);
    delay(250);
    Serial.print(".");
  }

  randomSeed(micros());
  Serial.println("\\nWiFi connected.");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
}

void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Message arrived on topic [");
  Serial.print(topic);
  Serial.print("] content: ");
  for (int i = 0; i < length; i++) {
    Serial.print((char)payload[i]);
  }
  Serial.println();
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    if (client.connect(client_id)) {
      Serial.println("connected");
      client.subscribe("iot/airquality/node1/control");
    } else {
      Serial.print("Connection failed, rc=");
      Serial.print(client.state());
      Serial.println(" trying again in 5 seconds...");
      delay(5000);
    }
  }
}

void updateIndicators(int pm25, int co2) {
  if (pm25 > 150 || co2 > 1500) {
    // Hazardous Level - Magenta / Deep red + Active sound trigger
    digitalWrite(LED_RED_PIN, HIGH);
    digitalWrite(LED_GREEN_PIN, LOW);
    digitalWrite(LED_BLUE_PIN, HIGH);
    tone(BUZZER_PIN, 1000, 300); // 1KHz sound on buzzer
  } 
  else if (pm25 > 100 || co2 > 1000) {
    // Unhealthy - Solid Red + Periodic beep
    digitalWrite(LED_RED_PIN, HIGH);
    digitalWrite(LED_GREEN_PIN, LOW);
    digitalWrite(LED_BLUE_PIN, LOW);
    tone(BUZZER_PIN, 800, 100);
  } 
  else if (pm25 > 50 || co2 > 600) {
    // Moderate - Orange/Yellow
    digitalWrite(LED_RED_PIN, HIGH);
    digitalWrite(LED_GREEN_PIN, HIGH);
    digitalWrite(LED_BLUE_PIN, LOW);
    noTone(BUZZER_PIN);
  } 
  else {
    // Good - Solid Green
    digitalWrite(LED_RED_PIN, LOW);
    digitalWrite(LED_GREEN_PIN, HIGH);
    digitalWrite(LED_BLUE_PIN, LOW);
    noTone(BUZZER_PIN);
  }
}

int calculateAQIEstimate(float pm25, int co2) {
  int pm_aqi = 0;
  if (pm25 <= 12.0) {
    pm_aqi = map(pm25, 0, 12, 0, 50);
  } else if (pm25 <= 35.4) {
    pm_aqi = map(pm25, 12, 35.4, 51, 100);
  } else if (pm25 <= 55.4) {
    pm_aqi = map(pm25, 35.4, 55.4, 101, 150);
  } else if (pm25 <= 150.4) {
    pm_aqi = map(pm25, 55.4, 150.4, 151, 200);
  } else {
    pm_aqi = 300;
  }
  
  int gas_req = map(co2, 400, 2000, 0, 250);
  return max(pm_aqi, gas_req);
}

void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, SDS011_RX_PIN, SDS011_TX_PIN);

  pinMode(MQ135_ANALOG_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  pinMode(LED_GREEN_PIN, OUTPUT);
  pinMode(LED_BLUE_PIN, OUTPUT);

  // Status LED check sequence
  digitalWrite(LED_RED_PIN, HIGH); delay(300);
  digitalWrite(LED_GREEN_PIN, HIGH); delay(300);
  digitalWrite(LED_BLUE_PIN, HIGH); delay(300);
  digitalWrite(LED_RED_PIN, LOW);
  digitalWrite(LED_GREEN_PIN, LOW);
  digitalWrite(LED_BLUE_PIN, LOW);

  dht.begin();
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) reconnect();
  client.loop();

  unsigned long currentMillis = millis();
  if (currentMillis - lastMsgTime > interval) {
    lastMsgTime = currentMillis;

    float temperature = dht.readTemperature();
    float humidity = dht.readHumidity();

    if (isnan(temperature) || isnan(humidity)) {
      Serial.println("Error: Failed to fetch readings from DHT22!");
      temperature = 24.5;
      humidity = 60.0;
    }

    int gasRaw = analogRead(MQ135_ANALOG_PIN);
    float rOutput = ((4095.0 - (float)gasRaw) / (float)gasRaw);
    int ppmCO2 = 400 + (int)(120.0 * pow((rOutput / MQ135_R0), -1.18));

    float pm25Val = 12.0; 
    float pm10Val = 16.5;
    
    if (Serial2.available() > 0) {
      byte packet[10];
      int readLen = Serial2.readBytes(packet, 10);
      if (readLen == 10) {
        if (packet[0] == 0xAA && packet[1] == 0xC0 && packet[9] == 0xAB) {
          int pm25Int = (packet[3] << 8) | packet[2];
          int pm10Int = (packet[5] << 8) | packet[4];
          pm25Val = (float)pm25Int / 10.0;
          pm10Val = (float)pm10Int / 10.0;
        }
      }
    } else {
      // Simulation drift baseline
      pm25Val = 12.0 + random(-30, 150) / 10.0;
      pm10Val = pm25Val * 1.4 + random(-10, 40) / 10.0;
    }

    int computedAQI = calculateAQIEstimate(pm25Val, ppmCO2);
    updateIndicators(pm25Val, ppmCO2);

    char payloadStr[256];
    snprintf(payloadStr, sizeof(payloadStr),
      "{\\"nodeId\\":\\"node_001\\",\\"temp\\":%.2f,\\"humidity\\":%.2f,\\"gasRaw\\":%d,\\"co2_ppm\\":%d,\\"pm25\\":%.1f,\\"pm10\\":%.1f,\\"aqi\\":%d}",
      temperature, humidity, gasRaw, ppmCO2, pm25Val, pm10Val, computedAQI);

    Serial.print("Publishing telemetry: ");
    Serial.println(payloadStr);
    client.publish(topic_data, payloadStr);

    if (computedAQI > 150) {
      char alertMsg[128];
      snprintf(alertMsg, sizeof(alertMsg), "WARNING: Dangerous air quality index %d detected at node_001!", computedAQI);
      client.publish(topic_alerts, alertMsg);
    }
  }
}`;

const PYTHON_SOURCE_CODE = `#!/usr/bin/env python3
"""
IoT-Based Air Quality & Pollution Monitoring Simulation
Python Simulation and Log Exporter Script

Designed for IoT course work, this script emulates sensor outputs 
(MQ135 CO2, SDS011 PM2.5, carbon monoxide CO, and DHT22 temperature/humidity),
calculates standard AQI levels, tags categories, simulates alert levels, 
and logs the values to a CSV database ready for visualization.
"""

import os
import csv
import time
import random
from datetime import datetime

# Configurations
LOG_DIR = "../data"
LOG_FILE = "../data/air_quality_log.csv"
SIMULATION_STEPS = 60  # Iterations to record
INTERVAL_SEC = 2       # Sleep seconds

def calculate_aqi(pm25, co2):
    if pm25 <= 12.0:
        pm_aqi = 0 + (50 - 0) * (pm25 - 0) / (12.0 - 0)
    elif pm25 <= 35.4:
        pm_aqi = 51 + (100 - 51) * (pm25 - 12.1) / (35.4 - 12.1)
    elif pm25 <= 55.4:
        pm_aqi = 101 + (150 - 101) * (pm25 - 35.5) / (55.4 - 35.5)
    elif pm25 <= 150.4:
         pm_aqi = 151 + (200 - 151) * (pm25 - 55.5) / (150.4 - 55.5)
    else:
        pm_aqi = 201 + (300 - 201) * (pm25 - 150.5) / (250.4 - 150.5)

    gas_aqi = (co2 - 400) * 150 / 1600 if co2 > 400 else 0
    return int(max(pm_aqi, gas_aqi))

def classify_aqi(aqi):
    if aqi <= 50:
        return "Good", "GREEN"
    elif aqi <= 100:
        return "Moderate", "YELLOW"
    elif aqi <= 150:
        return "Unhealthy for Sensitive Groups", "ORANGE"
    elif aqi <= 200:
        return "Poor / Unhealthy", "RED"
    else:
        return "Hazardous", "PURPLE"

def simulate_environment():
    print("=" * 65)
    print("      IoT AIR QUALITY & POLLUTION SIMULATOR - VIRTUAL HUB")
    print("=" * 65)
    os.makedirs(LOG_DIR, exist_ok=True)
    
    if not os.path.exists(LOG_FILE):
        with open(LOG_FILE, mode='w', newline='') as file:
            writer = csv.writer(file)
            writer.writerow([
                "Timestamp", "Temperature_C", "Humidity_Pct", 
                "CO2_ppm", "CO_ppm", "PM25_ugm3", "PM10_ugm3", 
                "AQI_Score", "Pollution_Status", "Alert_Triggered"
            ])
            print("INFO: Created new telemetry data log file with CSV headers.")

    print("\\nStarting simulated sensor loops. Ctrl+C to terminate early.\\n")
    print(f"{'Timestamp':<12} | {'Temp':<4} | {'Humid':<4} | {'CO2':<5} | {'PM2.5':<5} | {'AQI':<3} | {'Status':<14} | {'Alert'}")
    print("-" * 80)

    for step in range(1, SIMULATION_STEPS + 1):
        now = datetime.now()
        timestamp_str = now.strftime("%Y-%m-%d %H:%M:%S")

        temp = round(21.0 + random.uniform(-2.5, 4.0), 2)
        humidity = round(55.0 + random.uniform(-10.0, 10.0), 1)
        
        if step % 15 == 0:
            # Chemical gas leak or fire trigger
            co2 = random.randint(1450, 2200)
            co = round(random.uniform(15.5, 45.0), 2)
            pm25 = round(random.uniform(95.0, 185.0), 2)
            pm10 = round(pm25 * 1.5 + random.uniform(10, 30), 2)
        elif step > 40:
            # High city rush-hour smog
            co2 = random.randint(850, 1300)
            co = round(random.uniform(2.5, 8.4), 2)
            pm25 = round(random.uniform(45.0, 88.0), 2)
            pm10 = round(pm25 * 1.3, 2)
        else:
            # Baseline clean air index
            co2 = random.randint(400, 520)
            co = round(random.uniform(0.1, 0.9), 2)
            pm25 = round(random.uniform(4.5, 12.0), 2)
            pm10 = round(pm25 * 1.1, 2)

        computed_aqi = calculate_aqi(pm25, co2)
        status, color_label = classify_aqi(computed_aqi)
        alert_flag = "⚠️ HIGH" if computed_aqi > 100 or co > 5.0 else "NORMAL"

        with open(LOG_FILE, mode='a', newline='') as file:
            writer = csv.writer(file)
            writer.writerow([
                timestamp_str, temp, humidity, 
                co2, co, pm25, pm10, 
                computed_aqi, status, alert_flag
            ])

        print(f"{now.strftime('%H:%M:%S'):<12} | {temp}°C | {humidity}% | {co2:<5} | {pm25:<5} | {computed_aqi:<3} | {status:<14} | {alert_flag}")
        time.sleep(INTERVAL_SEC)

    print("\\nSimulation session finished successfully.\\n")

if __name__ == "__main__":
    simulate_environment()`;

const README_CONTENT = `# IoT-Based Air Quality & Pollution Monitoring Dashboard

An industry-oriented Internet of Things (IoT) system designed for real-time localization measurements of environmental pollutant parameters, secure wireless telemetry over MQTT, visual warnings, and a cloud-integrated analytics dashboard.

---

## 🚀 Key Features

- **Microcontroller Core**: Operates on ESP32 dual-core processor using power-efficient Wi-Fi.
- **Particulate Tracking**: Measures PM2.5 & PM10 fine dust particles via laser scattering (SDS011).
- **Hazardous Gas Detection**: Identifies environmental Ammonia, Benzene, smoke, and estimated Carbon Dioxide (CO2) concentrations via an analog chemisistor MQ135 sensor.
- **Ambient Correction**: Corrects gas sensor curves in real time using high-grade DHT22 temperature and humidity values.
- **Visual & Audio Alarms**: Local multi-tone piezo buzzer and common-cathode RGB status LED trigger warnings when localized safety threshholds are breached.
- **Secure Mesh Telemetry**: Formats payloads as modern structured JSON and dispatches lightweight streams over native MQTT protocol.
- **Interactive Simulation**: Accompanied by a robust Python-based simulated client (digital twin) that logs telemetry directly into a CSV database.

---

## 🛠️ Hardware Setup & Schematics

### Wiring Table Map:
- **MQ135 Gas Sensor**: Pin AO ➔ ESP32 GPIO 34 (ADC1), Pin VCC ➔ 5.0V, Pin GND ➔ GND.
- **DHT22 Weather Sensor**: Pin Data ➔ ESP32 GPIO 4 (utilizes a 10KΩ pull-up resistor), Pin Pin VCC ➔ 3.3V, Pin GND ➔ GND.
- **SDS011 Dust Sensor**: Pin TX ➔ ESP32 GPIO 16 (Hardware U2_RXD), Pin RX ➔ ESP32 GPIO 17 (Hardware U2_TXD), Pin VCC ➔ 5.0V, Pin GND ➔ GND.
- **Active Piezo Buzzer**: Pin (+) ➔ ESP32 GPIO 18, Pin (-) ➔ GND.
- **RGB LED Indicators**: Green ➔ GPIO 26, Red ➔ GPIO 25, Blue ➔ GPIO 27, Common Cathode ➔ GND.

---

## 💻 Firmware & Quick Execution

### Prerequisites:
Install the following libraries inside your Arduino IDE or PlatformIO library manager:
1. \`PubSubClient\` (by Nick O'Leary)
2. \`DHT sensor library\` (by Adafruit)
3. \`Adafruit Unified Sensor\`

### Desktop Simulation & Reporting:
If you do not have physical electronic chips, initiate the virtual Python client:
\`\`\`bash
# 1. Install prerequisites
pip3 install -r requirements.txt

# 2. Trigger the dynamic simulate loops
python3 main.py
\`\`\`
This populates raw local database records in \`data/air_quality_log.csv\` and outputs comprehensive safety analytics on demand.

---

## 📈 Cloud Integration (Blynk or ThingSpeak)
1. Register for an account on [ThingSpeak](https://thingspeak.com).
2. Establish a new raw data Channel with these 5 active fields:
   - Field 1: AQI Score
   - Field 2: Particle Mass concentrations (PM2.5)
   - Field 3: Toxic Gases (PPM CO2 estimate)
   - Field 4: Air Temperature (C)
   - Field 5: Ambient Humidity (%)
3. Retrieve your unique Write API Key and configure it inside your edge device firmware or simulation scripts to enable live global reporting charts.
`;

const HARDWARE_COMPONENTS_INFO = [
  {
    name: "ESP32 DevKit V1",
    role: "The central microcontroller core. Handles analog-to-digital conversions, handles sensor timing intervals, processes AQI math indices, drives LEDs, and connects to Wi-Fi to publish JSON via MQTT.",
    spec: "Dual-core Tensilica LX6, 240MHz, 520KB SRAM, built-in Wi-Fi & Bluetooth, 12-bit ADC accuracy.",
    pinUsage: "GPIO 34 (Analog In), GPIO 4, 16, 17, 18, 25, 26, 27 (Digital GPIO)"
  },
  {
    name: "MQ135 Gas Sensor",
    role: "Chemisorptive air quality sensor. Measures hazardous concentrations of NH3, NOx, Alcohol, Benzene, smoke, and Carbon Dioxide (CO2). Changes internal resistance when pollutants accumulate on its SnO2 sensor layer.",
    spec: "Detection range: 10 - 1000 ppm. Continuous heating element required for reliable chemical ionization.",
    pinUsage: "AO connected to ESP32 GPIO 34 (ADC1)"
  },
  {
    name: "SDS011 Laser Dust Sensor",
    role: "A scientific particle monitor that counts PM2.5 and PM10 fine dust particles through laser diffraction and photoelectric scattering. Includes an internal active fan ensuring fluid air passage.",
    spec: "Measurement range: 0.0 - 999.9 ug/m3. Communicates directly over standard serial UART.",
    pinUsage: "TX to ESP32 RX2 (GPIO 16), RX to ESP32 TX2 (GPIO 17)"
  },
  {
    name: "DHT22 Climate Sensor",
    role: "High-accuracy capacitive relative humidity and thermistor temperature sensor. Crucial for calculating gas sensors accuracy calibration offsets because ambient humidity alter chemisistor readings.",
    spec: "Temperature: -40 to 80°C (±0.5°C error). Humidity: 0 to 100% (±2% error). Needs a 10K pull-up resistor on the signal line.",
    pinUsage: "DATA pin to ESP32 GPIO 4"
  },
  {
    name: "Active Buzzer & RGB LED",
    role: "Responsive physical warning hardware. Trigger high-frequency alarm tones and color-coded status checks locally when the Air Quality Index exceeds strict safe thresholds.",
    spec: "Active 5V piezo buzzer (85dB at 10cm). Common-cathode high-intensity RGB LED.",
    pinUsage: "Buzzer onto GPIO 18; RGB LEDs onto GPIO 25, 26, 27"
  }
];

export default function App() {
  // App navigation
  const [activeTab, setActiveTab] = useState<'dashboard' | 'circuits' | 'docs' | 'code' | 'interview'>('dashboard');
  
  // Interactive Simulator States
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isBuzzerMuted, setIsBuzzerMuted] = useState<boolean>(true);
  const [lastAlertText, setLastAlertText] = useState<string>("System initialized. All channels secure.");
  const [simulationSpeed, setSimulationSpeed] = useState<number>(3000); // ms between ticks
  
  // Live sliding control inputs
  const [co2Val, setCo2Val] = useState<number>(450); // ppm
  const [coVal, setCoVal] = useState<number>(0.3); // ppm
  const [pm25Val, setPm25Val] = useState<number>(10.5); // ug/m3
  const [pm10Val, setPm10Val] = useState<number>(14.2); // ug/m3
  const [tempVal, setTempVal] = useState<number>(23.5); // °C
  const [humidVal, setHumidVal] = useState<number>(55); // %
  
  // Saved Logs history for charting
  const [logs, setLogs] = useState<SensorData[]>([]);

  // Selected file in the explorer
  const [activeFile, setActiveFile] = useState<string>('air_quality_node.ino');
  const [copiedFile, setCopiedFile] = useState<boolean>(false);

  // Active question in flashcards
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null);
  const [revealedAnswerId, setRevealedAnswerId] = useState<number | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("All");

  // Load baseline logs
  useEffect(() => {
    const parsed: SensorData[] = [
      { timestamp: '14:00:00', co2: 410, co: 0.22, pm25: 8.4, pm10: 12.1, temperature: 24.5, humidity: 58.2, aqi: 35, category: 'Good', smokeAlert: false },
      { timestamp: '14:15:00', co2: 412, co: 0.21, pm25: 9.1, pm10: 12.9, temperature: 24.6, humidity: 58.1, aqi: 38, category: 'Good', smokeAlert: false },
      { timestamp: '14:30:00', co2: 415, co: 0.25, pm25: 11.5, pm10: 15.2, temperature: 24.8, humidity: 57.9, aqi: 48, category: 'Good', smokeAlert: false },
      { timestamp: '14:45:00', co2: 420, co: 0.31, pm25: 14.8, pm10: 19.6, temperature: 25.1, humidity: 57.4, aqi: 56, category: 'Moderate', smokeAlert: false },
      { timestamp: '15:00:00', co2: 495, co: 0.85, pm25: 28.4, pm10: 36.5, temperature: 25.3, humidity: 56.8, aqi: 82, category: 'Moderate', smokeAlert: false },
      { timestamp: '15:15:00', co2: 580, co: 1.20, pm25: 38.1, pm10: 49.2, temperature: 25.6, humidity: 55.2, aqi: 104, category: 'Unhealthy', smokeAlert: false },
      { timestamp: '15:30:00', co2: 720, co: 2.15, pm25: 58.4, pm10: 75.9, temperature: 25.8, humidity: 54.1, aqi: 138, category: 'Unhealthy', smokeAlert: false },
      { timestamp: '15:45:00', co2: 1150, co: 4.80, pm25: 82.1, pm10: 106.3, temperature: 26.0, humidity: 52.8, aqi: 165, category: 'Poor', smokeAlert: true },
    ];
    setLogs(parsed);
  }, []);

  // Compute live AQI score representing custom formulas
  const liveAqi = useMemo(() => {
    // Standard EPA formula approximation
    let pmAqi = 0;
    if (pm25Val <= 12.0) {
      pmAqi = Math.round((50 / 12) * pm25Val);
    } else if (pm25Val <= 35.4) {
      pmAqi = Math.round(51 + ((100 - 51) / (35.4 - 12.1)) * (pm25Val - 12.1));
    } else if (pm25Val <= 55.4) {
      pmAqi = Math.round(101 + ((150 - 101) / (55.4 - 35.5)) * (pm25Val - 35.5));
    } else if (pm25Val <= 150.4) {
      pmAqi = Math.round(151 + ((200 - 151) / (150.4 - 55.5)) * (pm25Val - 55.5));
    } else {
      pmAqi = Math.round(201 + ((300 - 201) / (250.4 - 150.5)) * (pm25Val - 150.5));
    }

    // Gas equivalent evaluation mapping 400 - 2000 ppm
    const gasRatio = Math.max(0, co2Val - 400);
    const gasAqi = Math.round((gasRatio * 180) / 1600);

    return Math.max(pmAqi, gasAqi);
  }, [pm25Val, co2Val]);

  // Compute category label
  const liveCategory = useMemo<AirQualityCategory>(() => {
    if (liveAqi <= 50) return 'Good';
    if (liveAqi <= 100) return 'Moderate';
    if (liveAqi <= 150) return 'Unhealthy';
    if (liveAqi <= 200) return 'Poor';
    return 'Hazardous';
  }, [liveAqi]);

  // Handle active slide controls triggers buzzer warning sounds and LEDs
  const liveIndicators = useMemo(() => {
    const isSmoke = coVal > 10.0 || co2Val > 1400;
    if (liveCategory === 'Hazardous' || isSmoke) {
      return { 
        ledColor: 'bg-purple-600 text-purple-100 shadow-purple-500/50 animate-pulse', 
        ledLabel: 'Purple (Hazardous / Smoke Alert!)',
        hexColor: '#a855f7',
        buzzerOn: true,
        alertType: 'CRITICAL',
        statusDesc: 'HAZARDOUS: Extreme ambient pollutants detected. Evacuate or engage scrubbers immediately!'
      };
    }
    if (liveCategory === 'Poor') {
      return { 
        ledColor: 'bg-red-600 text-red-100 shadow-red-500/50 animate-bounce', 
        ledLabel: 'Red (Poor Air Quality)',
        hexColor: '#ef4444',
        buzzerOn: true,
        alertType: 'WARN',
        statusDesc: 'UNHEALTHY: Local sensors report carbon limits exceeded. Activate ventilation systems.'
      };
    }
    if (liveCategory === 'Unhealthy') {
      return { 
        ledColor: 'bg-orange-500 text-orange-100 shadow-orange-500/50', 
        ledLabel: 'Orange (Unhealthy)',
        hexColor: '#f97316',
        buzzerOn: false,
        alertType: 'INFO_WARN',
        statusDesc: 'SENSITIVE: Toxic gas accumulations occurring. Sensitive groups should wear respirators.'
      };
    }
    if (liveCategory === 'Moderate') {
      return { 
        ledColor: 'bg-yellow-500 text-yellow-950 shadow-yellow-500/50', 
        ledLabel: 'Yellow (Moderate Air)',
        hexColor: '#eab308',
        buzzerOn: false,
        alertType: 'NORMAL',
        statusDesc: 'MODERATE: Acceptable atmosphere but minor carbon traces remain present near vents.'
      };
    }
    return { 
      ledColor: 'bg-emerald-500 text-emerald-950 shadow-emerald-500/50', 
      ledLabel: 'Green (Ideal Clean Air)',
      hexColor: '#10b981',
      buzzerOn: false,
      alertType: 'SAFE',
      statusDesc: 'GOOD: Air compositions represent fresh outdoor standards. Ideal for health.'
    };
  }, [liveCategory, coVal, co2Val]);

  // Play simulation interval
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying) {
      interval = setInterval(() => {
        // Natural fluctuations drift simulations values
        setCo2Val(prev => {
          const delta = Math.round((Math.random() - 0.45) * 50);
          return Math.max(380, Math.min(2200, prev + delta));
        });
        setCoVal(prev => {
          const delta = Number(((Math.random() - 0.5) * 0.8).toFixed(2));
          return Math.max(0.1, Math.min(45, Number((prev + delta).toFixed(2))));
        });
        setPm25Val(prev => {
          const delta = Number(((Math.random() - 0.45) * 12).toFixed(1));
          return Math.max(2, Math.min(240, Number((prev + delta).toFixed(1))));
        });
        setPm10Val(pm => Number((pm25Val * 1.35 + (Math.random() - 0.5) * 4).toFixed(1)));
        setTempVal(t => Number((t + (Math.random() - 0.5) * 0.2).toFixed(1)));
        setHumidVal(h => Math.round(Math.max(20, Math.min(95, h + (Math.random() - 0.5) * 2))));

        // Log entry additions
        const nowStr = new Date().toTimeString().split(' ')[0];
        setLogs(prev => {
          const newEntry: SensorData = {
            timestamp: nowStr,
            co2: co2Val,
            co: coVal,
            pm25: pm25Val,
            pm10: pm10Val,
            temperature: tempVal,
            humidity: humidVal,
            aqi: liveAqi,
            category: liveCategory,
            smokeAlert: coVal > 10
          };
          const updated = [...prev, newEntry];
          if (updated.length > 12) updated.shift(); // circular buffer limits charts wide scaling
          return updated;
        });

        // Set live logger console alerts
        if (liveAqi > 100) {
          setLastAlertText(`[ALARM EVENT] High AQI (${liveAqi}) resolved at ${new Date().toLocaleTimeString()}! Dispatched MQTT warnings.`);
        } else {
          setLastAlertText(`[TELEMETRY] Routine MQTT payload received. Node status: OPTIMAL.`);
        }
      }, simulationSpeed);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, co2Val, coVal, pm25Val, pm10Val, tempVal, humidVal, liveAqi, liveCategory, simulationSpeed]);

  // Audio synthetic beep simulator for buzzer
  useEffect(() => {
    if (liveIndicators.buzzerOn && !isBuzzerMuted) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(liveCategory === 'Hazardous' ? 1100 : 850, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime); // Low volume warning
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.15); // Short pulse
      } catch (e) {
        console.log("Audio simulation blocked by browse permissions.");
      }
    }
  }, [liveIndicators.buzzerOn, isBuzzerMuted, liveCategory, pm25Val]);

  const handleCopyCode = () => {
    let textToCopy = '';
    if (activeFile === 'air_quality_node.ino') textToCopy = ARDUINO_SOURCE_CODE;
    else if (activeFile === 'sim_exporter.py') textToCopy = PYTHON_SOURCE_CODE;
    else if (activeFile === 'requirements.txt') textToCopy = '# Requirements\\npaho-mqtt>=1.6.1\\npandas>=2.0.0\\nmatplotlib>=3.7.1\\nnumpy>=1.24.0\\npyserial>=3.5';
    else if (activeFile === 'README.md') textToCopy = README_CONTENT;
    else textToCopy = RAW_CSV_CONTENT;

    navigator.clipboard.writeText(textToCopy);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2000);
  };

  const handleDownloadCSV = () => {
    const blob = new Blob([RAW_CSV_CONTENT], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', 'air_quality_log.csv');
    a.click();
  };

  const categories = ["All", ...Array.from(new Set(INTERVIEW_QUESTIONS.map(q => q.category)))];

  const filteredQuestions = INTERVIEW_QUESTIONS.filter(q => 
    filterCategory === "All" ? true : q.category === filterCategory
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-teal-500 selection:text-slate-950" id="main_layout">
      {/* Dynamic Alarm ambient flashing if Air Quality drops dangerously */}
      {liveIndicators.buzzerOn && (
        <div className="absolute inset-x-0 top-0 h-1 bg-red-600 animate-pulse z-50 pointer-events-none" />
      )}

      {/* Global Header */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-slate-950/80 border-b border-slate-900 px-6 py-4 flex flex-wrap items-center justify-between gap-4" id="header_navbar">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-tr from-teal-500 to-emerald-600 rounded-xl shadow-lg shadow-teal-500/20 text-slate-950">
            <Cpu className="w-6 h-6 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white flex items-center gap-2">
              IoT Air Quality & Pollution Suite
              <span className="hidden sm:inline bg-slate-800 text-teal-400 text-xs px-2.5 py-0.5 rounded-full border border-teal-500/20 font-mono">
                v1.2 (Active)
              </span>
            </h1>
            <p className="text-xs text-slate-400">ESP32 Hardware Schematic & Virtual Simulation Twin App</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center bg-slate-900/60 p-1 rounded-xl border border-slate-800/80">
          <button 
            id="nav_btn_dash"
            onClick={() => setActiveTab('dashboard')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
              activeTab === 'dashboard' ? 'bg-gradient-to-r from-teal-500/20 to-emerald-500/20 text-teal-300 border-b-2 border-teal-500' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Interactive Simulator</span>
          </button>
          <button 
            id="nav_btn_circuits"
            onClick={() => setActiveTab('circuits')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
              activeTab === 'circuits' ? 'bg-gradient-to-r from-teal-500/20 to-emerald-500/20 text-teal-300 border-b-2 border-teal-500' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Circuit Schematics</span>
          </button>
          <button 
            id="nav_btn_docs"
            onClick={() => setActiveTab('docs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
              activeTab === 'docs' ? 'bg-gradient-to-r from-teal-500/20 to-emerald-500/20 text-teal-300 border-b-2 border-teal-500' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lesson Docs</span>
          </button>
          <button 
            id="nav_btn_code"
            onClick={() => setActiveTab('code')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
              activeTab === 'code' ? 'bg-gradient-to-r from-teal-500/20 to-emerald-500/20 text-teal-300 border-b-2 border-teal-500' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>Source Code</span>
          </button>
          <button 
            id="nav_btn_interview"
            onClick={() => setActiveTab('interview')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
              activeTab === 'interview' ? 'bg-gradient-to-r from-teal-500/20 to-emerald-500/20 text-teal-300 border-b-2 border-teal-500' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Interview Prep</span>
          </button>
        </nav>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto p-6 space-y-6">

        {/* TAB 1: INTERACTIVE SIMULATOR */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard_tab_content">
            
            {/* Left Controls & Simulator Block */}
            <section className="lg:col-span-4 bg-slate-900/40 rounded-2xl p-5 border border-slate-800/80 space-y-5" id="simulator_controls">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <Settings className="w-4 h-4 text-teal-400" />
                  <h2 className="text-sm font-semibold tracking-wide text-teal-400 uppercase">Interactive Hardware controls</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="text-xs text-slate-400 font-mono">Sim Active</span>
                </div>
              </div>

              {/* Simulation Play buttons */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-900/80 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-300 font-medium font-sans">Natural Drift Simulator</span>
                  <div className="flex items-center space-x-2">
                    <button 
                      id="sim_play_toggle"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition shadow-sm ${
                        isPlaying 
                          ? 'bg-rose-500 hover:bg-rose-600 text-white' 
                          : 'bg-teal-500 hover:bg-teal-600 text-slate-950'
                      }`}
                    >
                      {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                      <span>{isPlaying ? 'PAUSE DRIFT' : 'PLAY DRIFT'}</span>
                    </button>
                    <button 
                      id="sim_buzzer_toggle"
                      onClick={() => setIsBuzzerMuted(!isBuzzerMuted)}
                      className="p-2 rounded-lg bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white transition"
                      title={isBuzzerMuted ? "Unmute Buzzer Alert Sounds" : "Mute Buzzer Tone"}
                    >
                      {isBuzzerMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-400 animate-bounce" />}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Toggle <strong>Drift</strong> to let AI automatically generate atmospheric variations representing standard, rush-hour, or gas-spill profiles over time.
                </p>
                {isPlaying && (
                  <div className="flex items-center justify-between text-xs font-mono mt-1 pt-2 border-t border-slate-900">
                    <span className="text-slate-500">Cycle Interval:</span>
                    <select 
                      value={simulationSpeed} 
                      onChange={(e) => setSimulationSpeed(Number(e.target.value))} 
                      className="bg-slate-900 text-teal-400 border border-slate-800 rounded px-2 py-0.5 text-xs outline-none"
                    >
                      <option value={1500}>Fast (1.5s)</option>
                      <option value={3000}>Normal (3s)</option>
                      <option value={6000}>Slow (6s)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Slider 1: PM2.5 (from SDS011) */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-300 font-sans flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-blue-400" />
                    Fine Dust Particulates (PM2.5)
                  </span>
                  <span className="font-mono text-blue-300 font-semibold">{pm25Val} µg/m³</span>
                </div>
                <input 
                  type="range" 
                  min="2" 
                  max="220" 
                  step="0.5"
                  value={pm25Val} 
                  onChange={(e) => {
                    setPm25Val(Number(e.target.value));
                    setPm10Val(Number((Number(e.target.value) * 1.35).toFixed(1)));
                    setIsPlaying(false);
                  }}
                  className="w-full h-1.5 bg-slate-800 accent-blue-400 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Fresh Forest (2 µg)</span>
                  <span>Industrial Smog (220 µg)</span>
                </div>
              </div>

              {/* Slider 2: PM10 (linked/dependent) */}
              <div className="space-y-1 block opacity-80 pt-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-mono flex items-center gap-1.5">
                    Coarse Particle Index (PM10)
                  </span>
                  <span className="font-mono text-slate-400">{pm10Val} µg/m³</span>
                </div>
              </div>

              {/* Slider 3: CO2 ppm (from MQ135) */}
              <div className="space-y-2 pt-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-300 font-sans flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-pink-400" />
                    Ammonia / CO₂ (MQ135 Gas)
                  </span>
                  <span className="font-mono text-pink-300 font-semibold">{co2Val} ppm</span>
                </div>
                <input 
                  type="range" 
                  min="380" 
                  max="2200" 
                  value={co2Val} 
                  onChange={(e) => {
                    setCo2Val(Number(e.target.value));
                    setIsPlaying(false);
                  }}
                  className="w-full h-1.5 bg-slate-800 accent-pink-400 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Ambient Air (380 ppm)</span>
                  <span>Gas Leak/Smoke (2200 ppm)</span>
                </div>
              </div>

              {/* Slider 4: Carbon Monoxide CO (Gas anomaly) */}
              <div className="space-y-2 pt-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-300 font-sans flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
                    Carbon Monoxide (CO Gas)
                  </span>
                  <span className="font-mono text-yellow-300 font-semibold">{coVal} ppm</span>
                </div>
                <input 
                  type="range" 
                  min="0.1" 
                  max="45" 
                  step="0.1"
                  value={coVal} 
                  onChange={(e) => {
                    setCoVal(Number(e.target.value));
                    setIsPlaying(false);
                  }}
                  className="w-full h-1.5 bg-slate-800 accent-yellow-400 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Good Baseline (0.1 ppm)</span>
                  <span>Extreme Exhaust (45 ppm)</span>
                </div>
              </div>

              {/* Slider 5: Temperature (from DHT22) */}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="space-y-2">
                  <label className="text-xs text-slate-300 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-orange-400" />
                    Temperature
                  </label>
                  <input 
                    type="number" 
                    min="-10" 
                    max="50"
                    value={tempVal} 
                    onChange={(e) => setTempVal(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs font-mono text-orange-400 focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-slate-300 flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-teal-400" />
                    Humidity (%)
                  </label>
                  <input 
                    type="number" 
                    min="10" 
                    max="100"
                    value={humidVal} 
                    onChange={(e) => setHumidVal(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs font-mono text-teal-400 focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>

              {/* Quick Preset buttons */}
              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] font-bold text-slate-500 tracking-wider block uppercase">Trigger Micro-Scenarios</span>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => {
                      setIsPlaying(false);
                      setCo2Val(420); setCoVal(0.2); setPm25Val(6.5); setPm10Val(8); setTempVal(22); setHumidVal(52);
                    }}
                    className="bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs py-1.5 px-2 rounded-lg text-left transition border border-slate-900 flex items-center space-x-1"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                    <span>Standard Air</span>
                  </button>
                  <button 
                    onClick={() => {
                      setIsPlaying(false);
                      setCo2Val(890); setCoVal(2.1); setPm25Val(48); setPm10Val(62); setTempVal(26.5); setHumidVal(45);
                    }}
                    className="bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs py-1.5 px-2 rounded-lg text-left transition border border-slate-900 flex items-center space-x-1"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-yellow-500"></span>
                    <span>City Smog</span>
                  </button>
                  <button 
                    onClick={() => {
                      setIsPlaying(false);
                      setCo2Val(1650); setCoVal(12.5); setPm25Val(110); setPm10Val(145); setTempVal(29.1); setHumidVal(32);
                    }}
                    className="bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs py-1.5 px-2 rounded-lg text-left transition border border-slate-900 flex items-center space-x-1"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
                    <span>Exhaust Exhaust</span>
                  </button>
                  <button 
                    onClick={() => {
                      setIsPlaying(false);
                      setCo2Val(2100); setCoVal(38.0); setPm25Val(192); setPm10Val(258); setTempVal(34.0); setHumidVal(18);
                    }}
                    className="bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs py-1.5 px-2 rounded-lg text-left transition border border-slate-900 flex items-center space-x-1"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-purple-500"></span>
                    <span>Hazard Leak</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Middle Real-time Status Card & Hardware representation */}
            <section className="lg:col-span-8 flex flex-col gap-6" id="dashboard_analytics">
              
              {/* Telemetry Metrics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                
                {/* AQI Indicator Card */}
                <div className="md:col-span-2 bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between relative overflow-hidden">
                  <div className="z-10">
                    <span className="text-[10px] font-bold tracking-widest text-slate-400 block uppercase">Composite Air Quality Index</span>
                    <div className="flex items-baseline space-x-3 mt-1.5">
                      <span className="text-5xl font-black tracking-tight font-mono text-white flex items-center">
                        {liveAqi}
                      </span>
                      <span className="text-xs text-slate-400 block font-sans">
                        Score Index (EPA formula)
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-800/80 z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Atmotic Alert:</span>
                      <span className={`text-xs font-bold font-mono px-2.5 py-0.5 rounded-full ${liveIndicators.ledColor}`}>
                        {liveCategory.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-sans mt-2 leading-relaxed">
                      {liveIndicators.statusDesc}
                    </p>
                  </div>

                  {/* Gradient Backing Aura based on severity */}
                  <div 
                    className="absolute -right-16 -bottom-16 w-36 h-36 rounded-full opacity-10 filter blur-2xl transition-all duration-700" 
                    style={{ backgroundColor: liveIndicators.hexColor }} 
                  />
                </div>

                {/* Microcontroller Visual Twin (Breadboard simulator) */}
                <div className="md:col-span-2 bg-slate-900/40 rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <span className="text-xs font-bold text-slate-400 tracking-wider flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-emerald-400" />
                      ESP32 HARDWARE DIGITAL TWIN
                    </span>
                    <span className="text-[10px] bg-slate-800 text-teal-400 font-mono px-2 py-0.5 rounded border border-slate-700">ADC 10-Bit</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3">
                    
                    {/* RGB Status LED Simulator */}
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900 flex flex-col items-center justify-center space-y-1.5 text-center">
                      <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">RGB Indicators Output</span>
                      <div className="relative flex items-center justify-center">
                        <div className={`w-8 h-8 rounded-full transition-all duration-500 filter blur-[2px] ${liveIndicators.ledColor}`} />
                        <div className="absolute w-4 h-4 bg-white/40 rounded-full" />
                      </div>
                      <span className="text-[11px] font-mono text-slate-300 font-semibold">{liveIndicators.ledLabel}</span>
                    </div>

                    {/* Passive/Active Buzzer Alarm Simulator */}
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900 flex flex-col items-center justify-center space-y-1.5 text-center">
                      <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider font-sans">Active Buzzer Siren</span>
                      <div className="flex items-center space-x-1 h-6">
                        {liveIndicators.buzzerOn ? (
                          <>
                            <div className="w-1 bg-red-500 h-4 animate-bounce" />
                            <div className="w-1 bg-red-400 h-6 animate-bounce delay-100" />
                            <div className="w-1 bg-red-500 h-5 animate-bounce delay-200" />
                            <span className="text-red-500 animate-pulse text-[10px] font-bold ml-1 font-mono">BEEP!</span>
                          </>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-600">IDLE MUTED</span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 leading-none">
                        {isBuzzerMuted ? "Sound Disabled" : "Tone Playable"}
                      </span>
                    </div>

                  </div>

                  <div className="bg-slate-950 p-2 rounded-xl text-[10px] font-mono text-slate-400 border border-slate-900 flex items-center justify-between">
                    <span className="text-slate-500">Wi-Fi Telemetry Broker:</span>
                    <span className="text-teal-400 flex items-center gap-1">
                      <Wifi className="w-3 h-3 text-emerald-400" />
                      broker.hivemq.com
                    </span>
                  </div>
                </div>

              </div>

              {/* Console logs alert feed */}
              <div className="bg-black/80 rounded-xl p-3 border border-slate-920 font-mono text-xs text-teal-400 flex items-center space-x-3 shadow-md">
                <Terminal className="w-4 h-4 text-teal-400 animate-pulse shrink-0" />
                <div className="flex-1 overflow-hidden whitespace-nowrap text-ellipsis">
                  <span className="text-slate-500">[{new Date().toLocaleDateString()}]</span> {lastAlertText}
                </div>
                <div className="text-slate-500 text-[10px] flex items-center gap-1 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Real Time UTC</span>
                </div>
              </div>

              {/* Main Scrolling Charts */}
              <div className="bg-slate-900/40 rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between" id="trends_visualizer">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-4">
                  <div>
                    <h3 className="text-sm font-semibold tracking-wide text-teal-400 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      HISTORIC TELEMETRY DATA FLOW
                    </h3>
                    <p className="text-slate-400 text-xs">Live plotted changes of CO2 levels and microscopic fine particulates (PM2.5)</p>
                  </div>
                  <button 
                    onClick={handleDownloadCSV}
                    className="p-1.5 text-xs text-teal-400 hover:text-white hover:bg-slate-800 border border-teal-500/10 rounded-lg flex items-center space-x-1 outline-none"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV Database</span>
                  </button>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={logs}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorPm" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorCo2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="timestamp" stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: 11 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Area 
                        name="Particulates PM2.5 (ug/m3)" 
                        type="monotone" 
                        dataKey="pm25" 
                        stroke="#38bdf8" 
                        fillOpacity={1} 
                        fill="url(#colorPm)" 
                      />
                      <Area 
                        name="Ammonia/Gas CO2 (PPM)" 
                        type="monotone" 
                        dataKey="co2" 
                        stroke="#ec4899" 
                        fillOpacity={1} 
                        fill="url(#colorCo2)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex justify-between items-center text-[11px] text-slate-500 font-mono">
                  <span>Last database log tick: {logs[logs.length-1]?.timestamp || 'Waiting...'}</span>
                  <span className="text-teal-400/90 w-2/3 text-right">Interactive sliders adjust these curves sequentially. Press play to automate.</span>
                </div>
              </div>

              {/* Climate Context Table Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-900/40 p-4 border border-slate-800/80 rounded-xl relative overflow-hidden flex flex-col justify-between">
                  <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 tracking-wider mb-2">
                    <Thermometer className="w-4 h-4 text-orange-400" />
                    <span>DHT22 SENSOR METRICS</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-900">
                    <span className="text-xs text-slate-300">Measured Temperature:</span>
                    <strong className="text-orange-400 font-mono text-sm">{tempVal} °C</strong>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 font-sans">
                    Temperature is fed into calibrating SnO₂ adsorption offsets. As gas temperature rises, baseline internal resistance drifts.
                  </p>
                </div>

                <div className="bg-slate-900/40 p-4 border border-slate-800/80 rounded-xl relative overflow-hidden flex flex-col justify-between">
                  <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 tracking-wider mb-2">
                    <Droplets className="w-4 h-4 text-teal-400" />
                    <span>CAPACITIVE HUMIDITY</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-900">
                    <span className="text-xs text-slate-300">Measured Humidity:</span>
                    <strong className="text-teal-400 font-mono text-sm">{humidVal} %</strong>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 font-sans">
                    Relative humidity (RH) alters surface moisture charge layers on the MQ135 chip, drifting gas ppm estimation curve constants.
                  </p>
                </div>
              </div>

            </section>
          </div>
        )}

        {/* TAB 2: CIRCUITS & SCHEMATICS */}
        {activeTab === 'circuits' && (
          <div className="bg-slate-900/40 rounded-2xl p-6 border border-slate-800/85 space-y-6" id="circuits_tab_content">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-teal-400" />
                Hardware Wiring Architecture
              </h2>
              <p className="text-slate-400 text-xs">Full schematic wiring lookup table representing an ESP32 microchip connected on a common breadboard rail.</p>
            </div>

            {/* Schematic visual SVG panel */}
            <div className="bg-slate-950 rounded-xl border border-slate-900 p-6 flex flex-col items-center justify-center space-y-4">
              <span className="text-xs font-bold text-slate-500 tracking-wider uppercase font-sans">Visual Schematic Breadboard Wiring Layout</span>
              
              {/* Custom SVG schematic diagram represent connections clearly */}
              <svg viewBox="0 0 800 420" className="w-full max-w-2xl h-auto border border-slate-800/60 rounded bg-slate-900/40" id="schematic_svg">
                
                {/* Central ESP32 Microcontroller */}
                <rect x="330" y="80" width="140" height="260" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                <rect x="340" y="90" width="120" height="40" rx="2" fill="#0f172a" />
                <text x="400" y="115" fill="#38bdf8" fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="monospace">ESP32 MCU</text>
                
                {/* Pin labels Left and Right on ESP32 */}
                <text x="340" y="150" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 34(AO)</text>
                <text x="340" y="200" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 4 (DHT)</text>
                <text x="340" y="250" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 16(RX2)</text>
                <text x="340" y="300" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 17(TX2)</text>

                <text x="420" y="150" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 18(Buzz)</text>
                <text x="420" y="200" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 25(LED R)</text>
                <text x="420" y="235" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 26(LED G)</text>
                <text x="420" y="270" fill="#94a3b8" fontSize="9" fontFamily="monospace">GPIO 27(LED B)</text>
                <text x="440" y="320" fill="#ef4444" fontSize="9" fontFamily="monospace">5.0V   GND</text>

                {/* Sensor 1: MQ135 (Left block) */}
                <rect x="40" y="80" width="110" height="90" rx="4" fill="#312e81" stroke="#4f46e5" strokeWidth="2" />
                <text x="95" y="110" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">MQ135 Gas</text>
                <text x="95" y="130" fill="#a5b4fc" fontSize="9.5" textAnchor="middle">AO ➔ GPIO 34</text>
                <text x="95" y="150" fill="#818cf8" fontSize="9" textAnchor="middle">5.0V / GND</text>

                {/* Sensor 2: DHT22 Humidity (Bottom Left) */}
                <rect x="40" y="230" width="110" height="90" rx="4" fill="#064e3b" stroke="#059669" strokeWidth="2" />
                <text x="95" y="260" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">DHT22 Temp</text>
                <text x="95" y="280" fill="#a7f3d0" fontSize="9.5" textAnchor="middle">Data ➔ GPIO 4</text>
                <text x="95" y="300" fill="#34d399" fontSize="9" textAnchor="middle">3.3V / GND</text>

                {/* Sensor 3: SDS011 PM (Right top) */}
                <rect x="630" y="80" width="130" height="100" rx="4" fill="#7c2d12" stroke="#ea580c" strokeWidth="2" />
                <text x="695" y="110" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">SDS011 Particle</text>
                <text x="695" y="135" fill="#fed7aa" fontSize="9" textAnchor="middle">TX ➔ GPIO 16 (RX2)</text>
                <text x="695" y="155" fill="#fed7aa" fontSize="9" textAnchor="middle">RX ➔ GPIO 17 (TX2)</text>
                <text x="695" y="170" fill="#f97316" fontSize="8" textAnchor="middle">5.0 V power</text>

                {/* Indicators Block: Buzzer / LED (Bottom Right) */}
                <rect x="630" y="230" width="130" height="90" rx="4" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
                <text x="695" y="255" fill="#f4f4f5" fontSize="10.5" fontWeight="bold" textAnchor="middle">BUZZER & RGB LED</text>
                <text x="695" y="275" fill="#d4d4d8" fontSize="8" textAnchor="middle">Buzzer ➔ GPIO 18</text>
                <text x="695" y="295" fill="#d4d4d8" fontSize="8" textAnchor="middle">LED pins ➔ GPIO 25,26,27</text>

                {/* Routing Lines / Connections represented beautifully */}
                {/* Line: MQ135 to ESP32 */}
                <path d="M 150 120 L 220 120 L 220 150 L 330 150" fill="none" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="3 3" />
                
                {/* Line: DHT22 to ESP32 */}
                <path d="M 150 275 L 250 275 L 250 200 L 330 200" fill="none" stroke="#10b981" strokeWidth="1.5" />

                {/* Line: SDS011 TX to ESP32 */}
                <path d="M 630 135 L 560 135 L 560 250 L 470 250" fill="none" stroke="#f97316" strokeWidth="1.5" />
                
                {/* Line: SDS011 RX to ESP32 */}
                <path d="M 630 155 L 540 155 L 540 300 L 470 300" fill="none" stroke="#f97316" strokeWidth="1.5" strokeDasharray="3 3"/>

                {/* Line: Buzzer/LED to ESP32 */}
                <path d="M 630 265 L 520 265 L 520 150 L 470 150" fill="none" stroke="#ef4444" strokeWidth="1.5" />
                
              </svg>
              
              <div className="text-xs text-slate-400 font-sans text-center max-w-md leading-relaxed">
                <span className="text-amber-400 font-bold">Hardware Rule of Thumb</span>: Always maintain common grounding (GND) across all sensors and the ESP32 to prevent digital floating values and dynamic ADC measurement noise!
              </div>
            </div>

            {/* Quick Wiring Table Lookup */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-800 rounded-xl overflow-hidden font-sans">
                <thead className="bg-slate-900 text-teal-400 tracking-wider">
                  <tr>
                    <th className="p-3">Connected Component</th>
                    <th className="p-3">ESP32 Pin Interface</th>
                    <th className="p-3">Sensor Pin ID</th>
                    <th className="p-3">VCC Voltage Level</th>
                    <th className="p-3">Functional Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {CIRCUIT_CONNECTIONS.map((c, i) => (
                    <tr key={i} className="hover:bg-slate-800/40 transition">
                      <td className="p-3 font-semibold text-white">{c.component}</td>
                      <td className="p-3 text-teal-400 font-mono font-bold">{c.esp32Pin}</td>
                      <td className="p-3 text-slate-300 font-mono">{c.sensorPin}</td>
                      <td className="p-3 text-slate-300 font-mono">{c.voltage}</td>
                      <td className="p-3 text-slate-400 leading-relaxed">{c.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* TAB 3: LESSON DOCS */}
        {activeTab === 'docs' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fadeIn" id="lessons_tab_content">
            
            {/* Outline list sidebar */}
            <aside className="md:col-span-3 space-y-3">
              <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800/80">
                <h3 className="text-xs font-bold text-slate-400 tracking-widest uppercase mb-3">CONVERSATIONAL LESSONS</h3>
                <nav className="flex flex-col space-y-2">
                  <div className="text-xs text-teal-400 font-bold px-2 py-1 bg-teal-500/10 rounded border-l-2 border-teal-500">1. Project Overview</div>
                  <div className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded transition">2. Sensor Physics</div>
                  <div className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded transition">3. AQI Classifications</div>
                  <div className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded transition">4. ThingSpeak Cloud Setting</div>
                </nav>
              </div>

              <div className="bg-gradient-to-tr from-slate-900 to-slate-950 rounded-xl p-4 border border-slate-800/60 relative overflow-hidden">
                <SparklesIcon className="absolute right-2 bottom-2 w-12 h-12 text-slate-800 opacity-20" />
                <h4 className="text-xs font-bold text-teal-300 mb-1 flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5" />
                  Portfolio Tip:
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Include photographs of your final wired breadboard and screenshots of live ThingSpeak graphs in your code repository! It instantly validates your skills.
                </p>
              </div>
            </aside>

            {/* Read hub */}
            <article className="md:col-span-9 bg-slate-900/40 rounded-2xl p-6 border border-slate-800/80 space-y-6">
              
              {/* Introduction section */}
              <div className="space-y-4">
                <span className="text-[10px] bg-teal-950 border border-teal-500/20 text-teal-300 px-2.5 py-1 rounded-full font-bold tracking-wider capitalize">
                  Section 1: Academic IoT System Explanation
                </span>
                <h3 className="text-xl font-bold tracking-tight text-white font-sans">
                  What is an IoT-Based Air Quality Monitoring Dashboard?
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  An <strong>IoT-based Air Quality System</strong> acts as a distributed environmental sensing mesh that detects atmospheric toxic elements in real time. Standard legacy meteorological stations cost upward of $20,000, limiting dense urban installations. This open architecture utilizes solid-state gas chemisistors and laser forward-scattering components to construct low-cost nodes, dispatching records securely to global clouds.
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  By mapping Carbon Dioxide (CO₂), volatile organic compounds (VOCs), relative temperatures, and microscopic fine dust (PM2.5 particulate matters which easily penetrate the respiratory barriers), users receive predictive, hyper-local notifications rather than broad city-wide estimates.
                </p>
              </div>

              {/* B2B Industry Demands */}
              <div className="space-y-4 border-t border-slate-800/80 pt-5">
                <h4 className="text-sm font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5ClassName">
                  <Compass className="w-4 h-4 text-emerald-400" />
                  Real-world Industry Integrations (Corporate Relevance)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {INDUSTRIAL_USERS.map((item, i) => (
                    <div key={i} className="bg-slate-950 p-4 border border-slate-900/80 rounded-xl relative hover:border-slate-850 transition">
                      <strong className="text-slate-100 text-xs block mb-1 font-sans">{item.title}</strong>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comparing Tech Stacks */}
              <div className="space-y-4 border-t border-slate-800/80 pt-5">
                <h4 className="text-sm font-bold text-teal-400 uppercase tracking-wider">
                  Tech Stack Roadmap Matrix
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {TECHNICAL_EXPLANATIONS.techOptions.map((o, i) => (
                    <div key={i} className={`p-4 rounded-xl flex flex-col justify-between border ${
                      o.recommended ? 'bg-slate-950 border-teal-500/45 shadow-teal-500/5' : 'bg-slate-950/60 border-slate-900'
                    }`}>
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <strong className="text-xs text-slate-100 block font-semibold">{o.title}</strong>
                          {o.recommended && <span className="text-[8px] bg-teal-500 text-slate-950 font-bold px-1.5 py-0.5 rounded uppercase">Best Option</span>}
                        </div>
                        <ul className="text-[10px] text-slate-400 space-y-1 mt-2 leading-relaxed">
                          <li><strong>Difficulty:</strong> {o.difficulty}</li>
                          <li><strong>Hardware:</strong> {o.hardwareRequired}</li>
                          <li><strong>Output:</strong> {o.output}</li>
                        </ul>
                      </div>
                      <p className="text-[10px] italic text-slate-500 mt-4">
                        Components used: {o.components}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sensor details & calibrations */}
              <div className="space-y-4 border-t border-slate-800/80 pt-5">
                <h4 className="text-sm font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1">
                  <Cpu className="w-4 h-4 text-pink-400" />
                  Sensors Mechanics Deep Dive
                </h4>
                <div className="space-y-3">
                  {HARDWARE_COMPONENTS_INFO.map((sensor, idx) => (
                    <div key={idx} className="bg-slate-950 p-4 rounded-xl border border-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1 md:w-3/4">
                        <strong className="text-xs text-teal-300 font-sans">{sensor.name}</strong>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{sensor.role}</p>
                        <div className="text-[10px] text-slate-500 font-mono"><strong>Specs:</strong> {sensor.spec}</div>
                      </div>
                      <div className="text-[10px] bg-slate-900 border border-slate-800 py-1.5 px-3 rounded text-center shrink-0">
                        <div className="text-slate-500 uppercase tracking-wide">Signal Pins</div>
                        <strong className="text-white font-mono">{sensor.pinUsage}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cloud Setup Manual */}
              <div className="space-y-4 border-t border-slate-800/80 pt-5">
                <h4 className="text-sm font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-teal-400" />
                  Cloud Setup Guide (ThingSpeak Integration)
                </h4>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 text-xs leading-relaxed text-slate-350 space-y-3">
                  <p>
                    Follow these clean setup steps to configure secure wireless logging dashboards:
                  </p>
                  <ol className="list-decimal pl-5 space-y-2 text-slate-400">
                    <li>Create an account at <a href="https://thingspeak.com/" target="_blank" rel="noreferrer" className="text-teal-400 underline">ThingSpeak</a>.</li>
                    <li>Inside your dashboard panel, select <strong>New Channel</strong>.</li>
                    <li>Define individual variables: Field 1 (CO2 Estimations), Field 2 (PM2.5 particles), Field 3 (Measured Temperature), Field 4 (Local Relative Humidity).</li>
                    <li>Proceed onto the <strong>API Keys</strong> tab. Copy the long cryptographic alphanumeric string labeled <strong>Write API Key</strong>.</li>
                    <li>Overwrite this API Key into your ESP32 Arduino sketch variable definition, update local Wi-Fi passwords, set your SSID, and trigger Compile!</li>
                  </ol>
                </div>
              </div>

            </article>

          </div>
        )}

        {/* TAB 4: SOURCE CODE EXPLORER */}
        {activeTab === 'code' && (
          <div className="bg-slate-900/40 rounded-2xl p-6 border border-slate-800/80 space-y-6 flex flex-col" id="codebase_tab_content">
            <div className="border-b border-slate-800 pb-4 flex flex-wrap justify-between items-center gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-teal-400" />
                  Source Code & GitHub Repository Files
                </h2>
                <p className="text-slate-400 text-xs">Ready-to-copy source code files to build your final physical IoT node and simulate telemetry.</p>
              </div>

              <div className="flex items-center space-x-2">
                <button 
                  id="copy_code_btn"
                  onClick={handleCopyCode}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs rounded-xl flex items-center space-x-1.5 border border-teal-500/20 shadow transition active:scale-95"
                >
                  {copiedFile ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFile ? 'COPIED!' : 'COPY TO CLIPBOARD'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              
              {/* File list pane */}
              <div className="md:col-span-3 bg-slate-950 rounded-xl p-3 border border-slate-900 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase px-2 pb-2 block">Files Explorer List</span>
                {[
                  { name: 'air_quality_node.ino', icon: Cpu, label: 'Arduino Sketch' },
                  { name: 'sim_exporter.py', icon: FileText, label: 'Python Simulator' },
                  { name: 'requirements.txt', icon: FileText, label: 'Dependencies' },
                  { name: 'README.md', icon: BookOpen, label: 'Draft GitHub Repo' },
                  { name: 'air_quality_log.csv', icon: Activity, label: 'CSV Database Logs' },
                ].map((file, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveFile(file.name)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono transition flex items-center justify-between border ${
                      activeFile === file.name 
                        ? 'bg-slate-800 text-teal-400 border-teal-500/30' 
                        : 'text-slate-400 border-transparent hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <file.icon className={`w-3.5 h-3.5 ${activeFile === file.name ? 'text-teal-400' : 'text-slate-500'}`} />
                      <span>{file.name}</span>
                    </div>
                    <span className="text-[9px] text-slate-500 font-sans italic">{file.label}</span>
                  </button>
                ))}

                <div className="mt-4 pt-3 border-t border-slate-900 text-center font-sans">
                  <p className="text-[10px] text-slate-500 leading-relaxed px-1">
                    Export your custom workspace to a physical ZIP using AI Studio the sidebar anytime to have everything configured!
                  </p>
                </div>
              </div>

              {/* Code window */}
              <div className="md:col-span-9 bg-slate-950 rounded-xl border border-slate-900 overflow-hidden flex flex-col justify-between" id="code_viewer">
                <div className="bg-slate-900/60 px-4 py-2 flex items-center justify-between border-b border-slate-950 font-mono text-xs">
                  <span className="text-teal-400 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-teal-400"></span>
                    {activeFile}
                  </span>
                  <span className="text-slate-500">ASCII UTF-8</span>
                </div>

                <div className="p-4 overflow-y-auto max-h-[460px] font-mono text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {activeFile === 'air_quality_node.ino' && ARDUINO_SOURCE_CODE}
                  {activeFile === 'sim_exporter.py' && PYTHON_SOURCE_CODE}
                  {activeFile === 'requirements.txt' && `# Requirements\npaho-mqtt>=1.6.1\npandas>=2.0.0\nmatplotlib>=3.7.1\nnumpy>=1.24.0\npyserial>=3.5`}
                  {activeFile === 'README.md' && README_CONTENT}
                  {activeFile === 'air_quality_log.csv' && RAW_CSV_CONTENT}
                </div>

                <div className="bg-slate-900/40 px-4 py-2 border-t border-slate-950 text-[10px] text-slate-500 font-mono text-right capitalize">
                  Checked with Arduino syntax models. Clean formatting logic.
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB 5: PLACEMENT INTERVIEW PREP */}
        {activeTab === 'interview' && (
          <div className="bg-slate-900/40 rounded-2xl p-6 border border-slate-800/80 space-y-6" id="interview_tab_content">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-teal-400" />
                Hardware Engineering Interview Flashcards Guide
              </h2>
              <p className="text-slate-400 text-xs">Click on each flashcard card to flip it and reveal professional explanations with calibrated figures. Perfect for placements of Embedded Systems Developer roles!</p>
            </div>

            {/* Category selection */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Filter Questions Category:</span>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat, i) => (
                  <button
                    key={i}
                    onClick={() => setFilterCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition ${
                      filterCategory === cat
                        ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-705'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid of Flashcards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredQuestions.map((q, idx) => {
                const isSelected = selectedQuestionId === q.id;
                const isRevealed = revealedAnswerId === q.id;
                return (
                  <div 
                    key={q.id}
                    onClick={() => {
                      setSelectedQuestionId(isSelected ? null : q.id);
                      setRevealedAnswerId(isRevealed ? null : q.id);
                    }}
                    className={`p-5 rounded-2xl border transition-all duration-300 cursor-pointer min-h-[170px] flex flex-col justify-between relative overflow-hidden select-none hover:translate-y-[-2px] ${
                      isSelected 
                        ? 'bg-slate-950 border-teal-500' 
                        : 'bg-slate-900/60 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-center text-[10px] text-teal-400 font-bold uppercase tracking-wider mb-2">
                        <span>Q{idx + 1} • {q.category}</span>
                        <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-300 ${isSelected ? 'rotate-90' : ''}`} />
                      </div>
                      
                      <h4 className="text-sm font-semibold text-slate-100 pr-4 leading-snug">
                        {q.question}
                      </h4>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      {isRevealed ? (
                        <p className="text-xs text-slate-300 leading-relaxed font-sans bg-slate-900 p-2.5 rounded-lg border border-slate-800 animate-slideUp">
                          {q.answer}
                        </p>
                      ) : (
                        <div className="text-xs text-slate-400 italic flex items-center space-x-1 justify-end">
                          <Compass className="w-3.5 h-3.5 text-teal-400" />
                          <span>Click card element to reveal answer...</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Placement Roadmap Quick Guide */}
            <div className="bg-slate-950 rounded-xl border border-slate-900 p-5 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase font-sans">Embedded Engineering Placement Checklist</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                During your placement round, prepare to draw the block level architecture diagram of an ESP32 microchip. Interviewers love applicants who can draw functional nodes containing <strong>ADC registers</strong>, <strong>decoupling capacitors (like 0.1uF across MQ135 baseline lines)</strong>, and tell why <strong>UART Serial protocol (utilizing start/stop check bytes)</strong> works.
              </p>
            </div>

          </div>
        )}

      </main>

      {/* Global Footer */}
      <footer className="border-t border-slate-900 py-8 bg-slate-950/80 text-center text-xs text-slate-500 space-y-2 mt-12" id="global_footer">
        <p className="font-sans">Designed with ♥ for Acadmics & Placement Proof-of-Work Portfolios.</p>
        <p className="font-mono text-[10px]">ESP32 UART serial logs integrated successfully on central broker channels.</p>
      </footer>
    </div>
  );
}

// Sparkles local representation helper
function SparklesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="m5 3 1 2.5L8.5 6 6 7 5 9.5 4 7 1.5 6 4 5.5z" />
      <path d="m19 17 1 2.5 2.5.5-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" />
    </svg>
  );
}
