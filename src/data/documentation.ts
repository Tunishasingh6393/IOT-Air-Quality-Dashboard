import { InterviewQuestion, CircuitPinConnection } from '../types';

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 1,
    category: "Project & System Design",
    question: "Explain your project.",
    answer: "This is an IoT-Based Air Quality & Pollution Monitoring project designed to measure key localized atmospheric parameters in real time. The hardware edge node is built around an ESP32 microcontroller, utilizing an MQ135 semiconductor sensor to detect toxic gases (approx. CO₂/VOCs), an SDS011 laser scattering sensor to measure Fine Particulates (PM2.5 & PM10), and a DHT22 sensor for temperature and humidity calibration. The readings are logged, used to estimate the Air Quality Index (AQI), and transmitted to a cloud dashboard via MQTT over Wi-Fi. It supports reactive local indicators (a piezo buzzer and common-cathode RGB status LED) that sound alarms and change colors when pollution levels cross safety limits."
  },
  {
    id: 2,
    category: "Sensors & Calibration",
    question: "How does the MQ135 sensor detect air pollutants, and what are its limitations?",
    answer: "The MQ135 is a metal-oxide semiconductor gas sensor. When heated in clean air, oxygen is adsorbed on the tin dioxide (SnO₂) surface, forming a potential barrier that increases resistance. In the presence of reducing gases (like Ammonia, Benzene, smoke, or CO₂), gas molecules react with adsorbed oxygen, releasing electrons and lowering the resistance. Its main limitations are cross-sensitivity (it cannot easily distinguish between ammonia vs. relative carbon dioxide without elaborate filter calibration) and temperature/humidity drift, which requires mathematical correction using values from a DHT22 sensor."
  },
  {
    id: 3,
    category: "Particulate Matter",
    question: "What is the working principle of the SDS011 or PMS5003 PM sensor?",
    answer: "These sensors operate on the principle of light scattering (laser diffraction). A fan draws air through a dark chamber containing a semiconductor red laser. When dust/smoke particles pass through the laser light beam, they scatter the light. An optical photodiode detector measures the intensity and pattern of this scattered light. The microprocessor converts this signal waveform into dust particle counts and sizes, calculating mass concentration in micrograms per cubic meter (µg/m³) for PM2.5 and PM10."
  },
  {
    id: 4,
    category: "Network & Protocol",
    question: "Why did you choose MQTT over HTTP for transferring sensor data in this IoT system?",
    answer: "MQTT (Message Queuing Telemetry Transport) is a lightweight, publish-subscribe binary messaging protocol, which makes it ideal for constrained IoT devices with low bandwidth and power constraints. It has a tiny header footprint (2 bytes) compared to the text-based overhead of HTTP requests. It maintains an active TCP connection to a broker, allowing instant bilateral communication (ideal for fast alert propagation) without the continuous connection hook setup and teardown overhead of HTTP polling."
  },
  {
    id: 5,
    category: "System Calibration",
    question: "How do you calibrate an MQ135 sensor to obtain accurate absolute concentrations in PPM?",
    answer: "To calculate PPM, we must find the sensor's current resistance ratio Rs/Ro. First,Ro (the sensor's baseline resistance in clean fresh air approx 400ppm CO2) must be calibrated. We place the sensor in fresh outdoor air, read the analog ADC value to compute Rs, and divide it by a standard constant from the datasheet. Once Ro is calculated and hardcoded in firmware, Rs/Ro ratios represent specific ppm values on the gas's sensitivity log-log scale. Corrected Rs can be adjusted with DHT22 temp/humidity factors using curve-fitting formulas from the MQ135 datasheet."
  },
  {
    id: 6,
    category: "Cloud Dashboard",
    question: "How does ThingSpeak calculate the AQI, and what fields did you define?",
    answer: "Our configuration defines 5 active telemetry fields in ThingSpeak: Field 1 (PM2.5), Field 2 (PM10), Field 3 (Estimated Gas concentration CO2), Field 4 (Temperature), and Field 5 (Humidity). ThingSpeak visualizes these fields in real time. For analytical AQI, we can either do calculations in the ESP32 before transmission or write a MATLAB Analysis visualization script inside ThingSpeak to fetch the raw data, apply EPA standard breakpoint equations, and display a gauge representing the composite national AQI category."
  },
  {
    id: 7,
    category: "Hardware Failures",
    question: "What failure modes did you anticipate in your outdoor deployment layout, and how do you prevent them?",
    answer: "Key failure modes include: 1) Moisture condensation and rain entering the housing—prevented by using an IP65 rated enclosure with downward-slanted micro-vents; 2) Particle build-up ruining the laser sensor—mitigated by choosing an SDS011 with an active intake tube pointing downwards that keeps direct dirt away, plus scheduling periodic sensor sleep cycles to maximize laser longevity; 3) Voltage drops over long cables—prevented by routing dedicated, decoupled 5V lanes and decoupling capacitors near the sensors."
  },
  {
    id: 8,
    category: "Hardware vs Simulation",
    question: "Why is a dual virtual-physical approach valuable in academic and industrial IoT engineering?",
    answer: "In real-world deployment, physical sensors might fail, suffer from supply chain delays, or require extensive staging. Preparing a high-fidelity Python virtual simulation ensures database pipelines, dashboard interfaces, and alarm alerting nodes can be verified end-to-end beforehand. This is called creating a 'Digital Twin'. It allows continuous integration testing of dashboard features and data logging while the hardware team constructs the physical edge devices."
  },
  {
    id: 9,
    category: "Edge Analytics",
    question: "How would you implement edge computing, and why can it reduce cellular subscription costs?",
    answer: "Instead of sending high-frequency raw sensor waveforms at 1Hz over costly Wi-Fi/GSM towers, the ESP32 can run edge analysis: computing moving averages, calculating localized AQI brackets, and detecting anomalies. The MCU evaluates a rule-engine locally; it only initiates high-priority alerts to the MQTT broker if thresholds are violated or standard 10-minute reports fail, drastically saving radio transmission duty-cycles, battery life, and cloud subscription costs."
  },
  {
    id: 10,
    category: "Industrial Standards",
    question: "How does this system align with government directives like Delhi NCR's GRAP or the US EPA standards?",
    answer: "Our firmware groups environmental sensors to evaluate the US EPA-defined Air Quality Index categories. By converting particulate count thresholds to indices classifiable into clean-air tiers (Good, Moderate, Unhealthy, Hazardous), governments can directly connect this data to Graded Response Action Plans (GRAP), trigger automation systems (like industrial smoke scrubbers or air filtration systems), and publish reliable citizen warnings."
  }
];

export const CIRCUIT_CONNECTIONS: CircuitPinConnection[] = [
  {
    component: "MQ135 Gas Sensor",
    esp32Pin: "GPIO 34 (ADC1_CH6)",
    sensorPin: "AO (Analog Out)",
    description: "Transmits raw analog voltage corresponding to air gas density. The ESP32 ADC converts this 0-3.3V range to a digital raw value.",
    voltage: "5.0V (VCC)"
  },
  {
    component: "MQ135 Gas Sensor",
    esp32Pin: "Ground (GND)",
    sensorPin: "GND",
    description: "Completes the circuit loop back to the central controller grounding rail.",
    voltage: "0V"
  },
  {
    component: "DHT22 Climate Sensor",
    esp32Pin: "GPIO 4 (with 10k Pull-Up)",
    sensorPin: "SDA / DATA",
    description: "Bi-directional single-bus proprietary protocol lines. Delivers temperature and humidity metrics reliably over distance.",
    voltage: "3.3V or 5V"
  },
  {
    component: "SDS011 Particle Sensor",
    esp32Pin: "GPIO 16 (RX2)",
    sensorPin: "TX (Transmit Pin)",
    description: "Transfers UART packet structure containing particles mass readings to the ESP32's hardware Serial2 port.",
    voltage: "5.0V (Power)"
  },
  {
    component: "SDS011 Particle Sensor",
    esp32Pin: "GPIO 17 (TX2)",
    sensorPin: "RX (Receive Pin)",
    description: "Accepts configuration packets (such as active/sleep states) dispatched from the microcontroller.",
    voltage: "5.0V (Power)"
  },
  {
    component: "Active Piezo Buzzer",
    esp32Pin: "GPIO 18",
    sensorPin: "Positive Interface (+)",
    description: "Triggered continuously during high smoke leakage or toxic PM2.5 alarms via tone generation code.",
    voltage: "3.3V (Logic)"
  },
  {
    component: "RGB Status Indicator",
    esp32Pin: "GPIO 25, 26, 27",
    sensorPin: "R, G, B pins",
    description: "Common cathode setup. R-pin turns red for poor air, G-pin highlights green for clean air, enabling simple visual telemetry.",
    voltage: "3.3V through 220Ω"
  }
];

export const INDUSTRIAL_USERS = [
  {
    title: "Smart Cities",
    desc: "Planners integrate dense, low-cost sensor meshes onto streetlights and bus shelters to create real-time hyperlocal pollution maps, enabling vehicle diversion and clean-air corridor planning.",
    icon: "Compass"
  },
  {
    title: "Industrial Plants",
    desc: "Refineries, chemical processing plants, and factories monitor toxic gas leaks and particulate emissions, triggering automated exhaust scrubbers and ensuring compliance with worker safety standards.",
    icon: "Layers"
  },
  {
    title: "Hospitals & Schools",
    desc: "Enforces healthy ventilation standards in classrooms and treatment rooms by monitoring levels of high carbon dioxide. Automated HVAC vents switch on when indoor CO2 levels climb past 1000 ppm.",
    icon: "Lightbulb"
  },
  {
    title: "Environmental Agencies",
    desc: "Supplement expensive regional environmental reference stations with thousands of low-cost IoT edge nodes, locating point-source polluters and tracking long-term wildfire smoke path distributions.",
    icon: "Activity"
  }
];

export const TECHNICAL_EXPLANATIONS = {
  arduinoCode: `// Click individual files to load full executable codes`,
  workflowSteps: [
    { title: "Air Quality Sensors", desc: "MQ135 and SDS011 continuously convert mechanical particulate density and gaseous chemical changes into analog voltages or serial data streams." },
    { title: "Microcontroller Node", desc: "The ESP32 reads these electrical signals, handles temperature offset calculations via the DHT22 local measurements, and packages values into lightweight JSON payloads." },
    { title: "Data Processing", desc: "The ESP32 firmware computes moving averages, processes EPA breakout standard tables, and estimates localized Air Quality Indices (AQIs)." },
    { title: "Cloud Messaging", desc: "Data is dispatched over localized Wi-Fi or cellular channels using the lightweight publish-subscribe MQTT protocol to central IoT Brokers or channels." },
    { title: "Dashboard & Alerts", desc: "Interactive dashboards log long-term datasets to databases (InfluxDB, ThingSpeak), triggering Twilio SMS, Telegram messages, or buzzer noises if states are violated." }
  ],
  techOptions: [
    {
      title: "Option A: Beginner Friendly (Arduino Classic)",
      components: "Arduino UNO + Serial Monitor + simulated sensor equations",
      difficulty: "Low",
      hardwareRequired: "Optional (Can be 100% simulated in Tinkercad)",
      output: "Raw CSV/analog telemetry printing to Arduino IDE serial console.",
      recommended: false
    },
    {
      title: "Option B: Recommended & Practical (Smart ESP32 Node)",
      components: "ESP32 MCU + MQ135 + DHT11/22 + ThingSpeak/Blynk over Wi-Fi",
      difficulty: "Moderate",
      hardwareRequired: "Highly Recommended (Wokwi supports full free simulation)",
      output: "Live web widget widgets, mobile widgets, triggers, and automated cloud graphs.",
      recommended: true
    },
    {
      title: "Option C: Advanced & Professional (Industrial Edge)",
      components: "ESP32 + Multiple electrochemical sensors + SDS011 PM Sensor + MQTT Broker + Grafana Dashboard",
      difficulty: "High",
      hardwareRequired: "Required for robust physical telemetry verification",
      output: "Secured enterprise database collections, high-speed telemetry dashboards, predictive forecasting.",
      recommended: false
    }
  ]
};
