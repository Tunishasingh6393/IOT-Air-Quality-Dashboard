# Sensor Hardware Specifications Reference

This guide outlines the datasheets, calibration math, and operating tolerances for each sensor integrated into the **IoT Air Quality & Pollution Monitoring Node**.

---

## 🌬️ 1. MQ-135 Gas Semiconductor Sensor

### Target Gases:
Primary sensitivity is mapped to Ammonia ($NH_3$), Nitrogen Oxides ($NO_x$), Alcohol, Benzene, smoke, and Carbon Dioxide ($CO_2$).

### Technical Specs:
* **Operating Voltage**: $5.0V \pm 0.1V$
* **Heating Resistance ($R_H$)**: $33\Omega \pm 5\%$
* **Heater Consumption ($P_H$)**: $\approx 800\text{mW}$
* **Load Resistance ($R_L$)**: Adjustable (typically $10\text{k}\Omega - 47\text{k}\Omega$ potentiometer)
* **Standard Test Concentration**: $100\text{ppm}$ NH3 or CO2

### Analytical Mathematical Curve Correction Formula:
The sensor resistance ($R_S$) drops exponentially relative to the concentration of target gas ($C$) in PPM:
$$\log(R_S / R_0) = -a \log(C) + b \implies C = \alpha \left(\frac{R_S}{R_0}\right)^{-\beta}$$
Where **$a$**, **$b$**, **$\alpha$**, and **$\beta$** are scaling constants retrieved using curve fitting on the MQ135 datasheet sensitivity charts.
* For $CO_2$ estimate under normal atmospheres: $\alpha \approx 116.6$, $\beta \approx 2.76$.

---

## 🎛️ 2. SDS011 Laser Scattering Fine Dust Sensor

### Target Particles:
Capable of classifying particulates into $PM_{2.5}$ (particle diameter $\le 2.5\mu\text{m}$) and $PM_{10}$ (particle diameter $\le 10\mu\text{m}$).

### Technical Specs:
* **Operating Voltage**: $5.0V$ Direct Current
* **Active Working Current**: $\approx 120\text{mA}$
* **Standby Low Power Current**: $< 200\mu\text{A}$
* **Response Frequency**: $1\text{Hz}$ (updates readings each second)
* **Relative Humidity Operation**: Up to $70\%$ non-condensing (high condensation can scatter light incorrectly, mimicking particles)
* **Laser Diode Life**: $8,000$ continuous operational hours (can be toggled using ESP32 deep sleep/standby commands to extend life beyond 2.5 years)

### UART Serial Packet Frame Protocol:
The SDS011 transmits its measurement vector on a fixed standard frame at $9600 \text{ baud}$:
| Data Byte | Represented Function | Description |
| :--- | :--- | :--- |
| `Byte 0` | Header Byte | Fixed at `0xAA` |
| `Byte 1` | Command ID | Fixed at `0xC0` |
| `Byte 2` | $PM_{2.5}$ Low Byte | Combined with Byte 3: $(PM_{2.5} \text{ High} \times 256 + PM_{2.5} \text{ Low}) / 10$ |
| `Byte 3` | $PM_{2.5}$ High Byte | High-order scale byte |
| `Byte 4` | $PM_{10}$ Low Byte | Combined with Byte 5: $(PM_{10} \text{ High} \times 256 + PM_{10} \text{ Low}) / 10$ |
| `Byte 5` | $PM_{10}$ High Byte | High-order scale byte |
| `Byte 6-7` | Device ID Bytes | Hardcoded hardware module identifier numbers |
| `Byte 8` | Checksum Value | Sum of bytes 2 to 7 (validated on receiver) |
| `Byte 9` | Footer Byte | Fixed at `0xAB` |

---

## 🌡️ 3. DHT22 Digital Climate Sensor

### Target Parameters:
Ambient atmospheric temperature in degrees Celsius ($^{\circ}C$) and relative humidity percentage ($\%$).

### Technical Specs:
* **Humidity Measurement Range**: $0\% - 100\% \text{ RH}$ ($\pm 2.0\%$ typical accuracy)
* **Temperature Range**: $-40^{\circ}C - 80^{\circ}C$ ($\pm 0.5^{\circ}C$ absolute accuracy)
* **Sampling Rate**: $0.5\text{Hz}$ (every 2 seconds)
* **Operating Power**: $3.3V - 5.5V$ DC
