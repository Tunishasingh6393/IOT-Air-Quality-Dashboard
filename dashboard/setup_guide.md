# Interactive Dashboard Configuration Guide

To deploy your live cloud dashboard, you can utilize public commercial IoT suites such as **ThingSpeak by MathWorks** or **Blynk IoT**. Follow this guide to link either the physical ESP32 edge node or the virtual Python simulation twin.

---

## 📊 Setup with ThingSpeak (Recommended for Environmental Charts)

ThingSpeak allows you to stream values, compute secondary indices using MATLAB, and draw real-time telemetry gauges.

### Setup Instructions:
1. Go to [ThingSpeak](https://thingspeak.com/) and register a free student account.
2. Under the **Channels** menu, select **My Channels**, then click **New Channel**.
3. Fill in the primary details:
   - **Name**: `IoT Air Quality Monitor`
   - **Description**: `Atmospheric parameters tracking`
4. Enable and label the following fields:
   - **Field 1**: `AQI Score` (Combined Air Quality Index)
   - **Field 2**: `PM25 Concentration (ug/m3)`
   - **Field 3**: `CO2 PPM (MQ135 Approximation)`
   - **Field 4**: `Ambient Temperature (C)`
   - **Field 5**: `Relative Humidity (%)`
5. Click **Save Channel** at the bottom.
6. Open the **API Keys** tab:
   - Copy the **Write API Key**. You will paste this key into your ESP32 Arduino code (`YOUR_THINGSPEAK_WRITE_API_KEY`) or simulation payload sender to start charting live datasets.

---

## 📱 Setup with Blynk IoT (Best for Real-time Mobile App & Alerts)

Blynk provides an intuitive drag-and-drop dashboard for both smartphones and web browser dashboards, with ready-made alert buttons.

### Setup Instructions:
1. Create a developer account on [Blynk.io](https://blynk.io/).
2. Establish a new **Template**: Name it `Air Quality Monitor` and choose **ESP32** with Connection type **WiFi**.
3. Create the following **Datastreams** (Virtual Pins):
   - `V1` (Integer, Min: 0, Max: 500) ➔ **AQI Score**
   - `V2` (Float, Min: 0, Max: 300) ➔ **PM2.5 Level**
   - `V3` (Integer, Min: 400, Max: 2500) ➔ **CO2 PPM**
   - `V4` (Float, Min: -10, Max: 60) ➔ **Temperature**
   - `V5` (Integer, Min: 10, Max: 100) ➔ **Humidity**
4. Set up a Web Dashboard with **Gauges** mapped to `V1` and `V3`, and historical **Chart** graphs mapped to `V2`.
5. Under Blynk notifications, design an **Event Trigger** with rule-engine:
   - *If `V1` > 100, trigger Webhook Alert or Push Notification: "⚠️ Danger! High Ambient Air Pollution Recorded."*
6. Copy the **Blynk Auth Token** from your device settings page and paste it into your device sketch firmware.
