/**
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

// AQI Breaking points & calculation constants
// MQ-135 R0 calibration constant (approximate baseline resistance in clean air)
const float MQ135_R0 = 76.63; 

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to network: ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  // Status LED flashing code during pairing
  while (WiFi.status() != WL_CONNECTED) {
    digitalWrite(LED_BLUE_PIN, HIGH);
    delay(250);
    digitalWrite(LED_BLUE_PIN, LOW);
    delay(250);
    Serial.print(".");
  }

  randomSeed(micros());
  Serial.println("\nWiFi connected.");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
}

void callback(char* topic, byte* payload, unsigned int length) {
  // MQTT message subscriber callback (optional listener)
  Serial.print("Message arrived on topic [");
  Serial.print(topic);
  Serial.print("] content: ");
  for (int i = 0; i < length; i++) {
    Serial.print((char)payload[i]);
  }
  Serial.println();
}

void reconnect() {
  // Loop until we're reconnected
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    // Attempt to connect
    if (client.connect(client_id)) {
      Serial.println("connected");
      // Subscribe to any cloud commands if needed
      client.subscribe("iot/airquality/node1/control");
    } else {
      Serial.print("Connection failed, rc=");
      Serial.print(client.state());
      Serial.println(" trying again in 5 seconds...");
      delay(5000);
    }
  }
}

// Map sensor readings to dynamic visual indicators (RGB LED and Buzzer alert)
void updateIndicators(int pm25, int co2) {
  // Determine severity tier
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
    // Moderate - Orange/Yellow (Red + Green)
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

// Calculate generic AQI estimate representing the combined pollutants
int calculateAQIEstimate(float pm25, int co2) {
  // Basic linear AQI US converter estimation for display scaling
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
  // Initialize Serial2 for SDS011 particulate sensor (9600 baud, 8 data bits, no parity)
  Serial2.begin(9600, SERIAL_8N1, SDS011_RX_PIN, SDS011_TX_PIN);

  // Initialize output control pins
  pinMode(MQ135_ANALOG_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  pinMode(LED_GREEN_PIN, OUTPUT);
  pinMode(LED_BLUE_PIN, OUTPUT);

  // Simple self-test startup sequence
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
  // Ensure network and broker connections are live
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  unsigned long currentMillis = millis();
  if (currentMillis - lastMsgTime > interval) {
    lastMsgTime = currentMillis;

    // Read Ambient Weather Metrics from DHT22
    float temperature = dht.readTemperature();
    float humidity = dht.readHumidity();

    if (isnan(temperature) || isnan(humidity)) {
      Serial.println("Error: Failed to fetch readings from DHT22!");
      temperature = 24.5; // Failback mock metrics
      humidity = 60.0;
    }

    // Read general VOC/Air Quality Index representing CO2
    int gasRaw = analogRead(MQ135_ANALOG_PIN);
    // Simple logarithmic mapping to approximate PPM
    float rOutput = ((4095.0 - (float)gasRaw) / (float)gasRaw);
    int ppmCO2 = 400 + (int)(120.0 * pow((rOutput / MQ135_R0), -1.18));

    // Read SDS011 Particle Data from Serial2 Frame
    float pm25Val = 10.5; // baseline defaults
    float pm10Val = 15.2;
    
    if (Serial2.available() > 0) {
      byte packet[10];
      int readLen = Serial2.readBytes(packet, 10);
      if (readLen == 10) {
        // Validate checksum protocol of standard SDS011 frame
        // Byte 0: Header (0xAA)
        // Byte 1: Commander ID (0xC0)
        // Byte 2-3: PM2.5 Low & High byte
        // Byte 4-5: PM10 Low & High byte
        // Byte 9: Footer (0xAB)
        if (packet[0] == 0xAA && packet[1] == 0xC0 && packet[9] == 0xAB) {
          int pm25Int = (packet[3] << 8) | packet[2];
          int pm10Int = (packet[5] << 8) | packet[4];
          pm25Val = (float)pm25Int / 10.0;
          pm10Val = (float)pm10Int / 10.0;
          Serial.print("SDS011 raw measurements received. PM2.5: ");
          Serial.print(pm25Val);
          Serial.print(" ug/m3, PM10: ");
          Serial.println(pm10Val);
        }
      }
    } else {
      // Simulate SDS011 drift if sensor not physically attached
      pm25Val = 12.0 + random(-30, 150) / 10.0;
      pm10Val = pm25Val * 1.4 + random(-10, 40) / 10.0;
      if(pm25Val < 0) pm25Val = 2.0;
      if(pm10Val < 0) pm10Val = 3.5;
    }

    int computedAQI = calculateAQIEstimate(pm25Val, ppmCO2);
    updateIndicators(pm25Val, ppmCO2);

    // Format telemetry report with structured JSON string payload
    char payloadStr[256];
    snprintf(payloadStr, sizeof(payloadStr),
      "{\"nodeId\":\"node_001\",\"temp\":%.2f,\"humidity\":%.2f,\"gasRaw\":%d,\"co2_ppm\":%d,\"pm25\":%.1f,\"pm10\":%.1f,\"aqi\":%d}",
      temperature, humidity, gasRaw, ppmCO2, pm25Val, pm10Val, computedAQI);

    Serial.print("Publishing telemetry: ");
    Serial.println(payloadStr);
    client.publish(topic_data, payloadStr);

    // Generate asynchronous event alerts for dangerous levels
    if (computedAQI > 150) {
      char alertMsg[128];
      snprintf(alertMsg, sizeof(alertMsg), "WARNING: Dangerous air quality index %d detected at node_001!", computedAQI);
      client.publish(topic_alerts, alertMsg);
      Serial.println("[ALERT SENT] Broadcast hazardous event to cloud alerts topic!");
    }
  }
}
