# Circuit Schematic & Wiring Guide

This document describes the circuit setup for the **IoT Air Quality & Pollution Monitoring Node**. It provides pinout explanations and an ASCII schematic showing how sensors, logic boards, indicators, and warning lines wire up with the central **ESP32 controller**.

---

## 🔌 Complete Wire-Mapping Reference Table

All connection blocks require dedicated physical ground and VCC tracks. Ensure your power routes are decoupled with capacitors to protect the sensors from momentary high WiFi transmit currents.

| Target Sensor | Sensor Pin Name | ESP32 GPIO Port Connected | Operational Output Voltage | Description / Operational Role |
| :--- | :--- | :--- | :--- | :--- |
| **MQ-135 Gas Sensor** | AO (Analog Out) | `GPIO 34 (ADC1)` | 5.0 Volts (Powered off VCC) | Transmits variable analog voltage matching air toxic compounds presence. |
| | GND | `GND` | 0.0 Volts | Completes the sensor grounding loop. |
| | VCC | `5V (VIN)` | 5.0 Volts | Supplies energy to the MQ135 internal heating element. |
| **DHT22 Climate** | DATA (Signal Out) | `GPIO 4` (with 10kΩ pull-up) | 3.3V or 5.0V | Dispatches temperature and humidity streams single-bus. |
| | VCC | `3.3V / 5.0V` | 3.3V / 5.0V | Powers the digital humi-element module. |
| | GND | `GND` | 0.0 Volts | Grounding line. |
| **SDS011 Fine Dust** | TXD (Transmit) | `GPIO 16 (Hardware RX2)` | 5.0 Volts | Sends particulate mass arrays via UART serial. |
| | RXD (Receive) | `GPIO 17 (Hardware TX2)` | 5.0 Volts | Receives settings / standby commands from ESP32. |
| | VCC | `5.0V` | 5.0 Volts | Powers laser photodiode and intake micro-fan assembly. |
| | GND | `GND` | 0.0 Volts | Grounding line. |
| **Active Sound Buzzer** | (+) Interface | `GPIO 18` | 3.3 Volts (Logic Driven) | Emits active continuous acoustic alarm at dangerous AQI. |
| | (-) Interface | `GND` | 0.0 Volts | Grounding line. |
| **Common-Cathode RGB** | R PIN (Red Pin) | `GPIO 25` (through 220Ω) | 3.3 Volts | Illuminates Orange/Red warning spectrums. |
| | G PIN (Green Pin) | `GPIO 26` (through 220Ω) | 3.3 Volts | Illuminates solid Green standard clean-air indicator. |
| | B PIN (Blue Pin) | `GPIO 27` (through 220Ω) | 3.3 Volts | Illuminates Blue for WiFi pairing feedback status. |
| | Cathode | `GND` | 0.0 Volts | Ground hook. |

---

## ⚡ ASCII Electronic Circuit Topology Diagram

Below is the structured electrical wiring representation:

```
                            +-------------------------+
                            |     ESP32 DEVKIT V1     |
                            |                         |
       (DATA) GPIO 4  <=====| [D4]               [5V] |======> (5V VCC Rail)
   (ADC1_CH6) GPIO 34 <=====| [D34]             [GND] |======> (Common GND Rail)
        (RX2) GPIO 16 <=====| [RX2/D16]        [3.3V] |======> (3.3V VCC Rail)
        (TX2) GPIO 17 <=====| [TX2/D17]               |
      (BUZZER) GPIO 18 <====| [D18]                   |
     (LED RED) GPIO 25 <====| [D25]                   |
   (LED GREEN) GPIO 26 <====| [D26]                   |
    (LED BLUE) GPIO 27 <====| [D27]                   |
                            +-------------------------+
                                    |       |       |
                                    v       v       v
 
  +-------------------------------------------------------------------------+
  |                             SENSOR WIRING BLOCKS                        |
  +-------------------------------------------------------------------------+
 
  1. DHT22 (Weather Digital Bus)
     [ VCC ] ----------------> +3.3V Rail (or +5V)
     [ DATA] <---------------- GPIO 4 (With 10k Ohm Resistor tied up to VCC)
     [ GND ] ----------------> Ground Rail
 
  2. MQ135 (Toxic Gas Semiconductor)
     [ VCC ] ----------------> +5V Rail (Requires 5V for heating element coil)
     [ AO  ] ----------------> GPIO 34 (ADC Analog-to-Digital Converter)
     [ GND ] ----------------> Ground Rail
 
  3. SDS011 / PMS5003 (Particulate Laser Tracker)
     [ VCC ] ----------------> +5V Rail (For laser fan)
     [ TXD ] ---------------> GPIO 16 (Hardware UART U2_RXD)
     [ RXD ] <---------------- GPIO 17 (Hardware UART U2_TXD)
     [ GND ] ----------------> Ground Rail
 
  4. Active Piezo Warning Alarm
     [  +  ] <---------------- GPIO 18 (Outputs active frequencies on threat)
     [  -  ] ----------------> Ground Rail
 
  5. Status Multi-color LED
     [  R  ] <---------------- GPIO 25 (Red LED color - via 220 Ohm current limiter)
     [  G  ] <---------------- GPIO 26 (Green LED color - via 220 Ohm current limiter)
     [  B  ] <---------------- GPIO 27 (Blue Status indicator - via 220 Ohm current limiter)
     [ GND ] ----------------> Ground Rail
```

*Note: For actual physical deployment onto breadboards, ensure the MQ135 is pre-heated (burned-in) for at least 24-48 hours prior to logging target measurements, as heater resistance stabilizes only after initial organic layers on SnO2 have ionized completely.*
