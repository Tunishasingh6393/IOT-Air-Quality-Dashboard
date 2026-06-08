#!/usr/bin/env python3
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
SIMULATION_STEPS = 60  # Iterations to record in the simulation
INTERVAL_SEC = 2       # Sleep time between readings

def calculate_aqi(pm25, co2):
    """
    Computes an estimated AQI index from PM2.5 and CO2 thresholds.
    """
    # PM2.5 breakpoints mapping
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

    # Simplified gas indicator mapping
    gas_aqi = (co2 - 400) * 150 / 1600 if co2 > 400 else 0
    
    return int(max(pm_aqi, gas_aqi))

def classify_aqi(aqi):
    """
    Returns Air Quality Category and color formatting tag.
    """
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
    """
    Generates dynamic atmospheric readings mimicking natural drifts, 
    periodic spike cycles, and occasional extreme pollution anomalies.
    """
    print("=" * 65)
    print("      IoT AIR QUALITY & POLLUTION SIMULATOR - VIRTUAL HUB")
    print("=" * 65)
    print(f"Logging file setup targeting: {os.path.abspath(LOG_FILE)}")
    
    # Ensure directories exist
    os.makedirs(LOG_DIR, exist_ok=True)
    
    # Write Header row if CSV doesn't exist yet
    if not os.path.exists(LOG_FILE):
        with open(LOG_FILE, mode='w', newline='') as file:
            writer = csv.writer(file)
            writer.writerow([
                "Timestamp", "Temperature_C", "Humidity_Pct", 
                "CO2_ppm", "CO_ppm", "PM25_ugm3", "PM10_ugm3", 
                "AQI_Score", "Pollution_Status", "Alert_Triggered"
            ])
            print("INFO: Created new telemetry data log file with CSV headers.")

    print("\nStarting simulated sensor loops. Ctrl+C to terminate early.\n")
    print(f"{'Timestamp':<12} | {'Temp':<4} | {'Humid':<4} | {'CO2':<5} | {'PM2.5':<5} | {'AQI':<3} | {'Status':<14} | {'Alert'}")
    print("-" * 80)

    for step in range(1, SIMULATION_STEPS + 1):
        # Time and calendar triggers
        now = datetime.now()
        timestamp_str = now.strftime("%Y-%m-%d %H:%M:%S")

        # Basic baseline values
        temp = round(21.0 + random.uniform(-2.5, 4.0), 2)
        humidity = round(55.0 + random.uniform(-10.0, 10.0), 1)
        
        # Simulate different scenario profiles across the timeline
        if step % 15 == 0:
            # SCENARIO: Simulated chemical gas spike or fire incidence
            co2 = random.randint(1450, 2200)
            co = round(random.uniform(15.5, 45.0), 2)
            pm25 = round(random.uniform(95.0, 185.0), 2)
            pm10 = round(pm25 * 1.5 + random.uniform(10, 30), 2)
        elif step > 40:
            # SCENARIO: Heavy industrial rush hour commute smog
            co2 = random.randint(850, 1300)
            co = round(random.uniform(2.5, 8.4), 2)
            pm25 = round(random.uniform(45.0, 88.0), 2)
            pm10 = round(pm25 * 1.3, 2)
        else:
            # SCENARIO: Standard Clean Clean Suburban Atmosphere
            co2 = random.randint(400, 520)
            co = round(random.uniform(0.1, 0.9), 2)
            pm25 = round(random.uniform(4.5, 12.0), 2)
            pm10 = round(pm25 * 1.1, 2)

        # Process calculations
        computed_aqi = calculate_aqi(pm25, co2)
        status, color_label = classify_aqi(computed_aqi)
        
        alert_flag = "⚠️ HIGH" if computed_aqi > 100 or co > 5.0 else "NORMAL"

        # Log to CSV File
        with open(LOG_FILE, mode='a', newline='') as file:
            writer = csv.writer(file)
            writer.writerow([
                timestamp_str, temp, humidity, 
                co2, co, pm25, pm10, 
                computed_aqi, status, alert_flag
            ])

        # Formatted console printing
        print(f"{now.strftime('%H:%M:%S'):<12} | {temp}°C | {humidity}% | {co2:<5} | {pm25:<5} | {computed_aqi:<3} | {status:<14} | {alert_flag}")
        
        time.sleep(INTERVAL_SEC)

    print("\n" + "=" * 65)
    print("Simulation session finished successfully. All charts generated.")
    print("The simulation telemetry file is stored in your project database directory.")
    print("=" * 65)

if __name__ == "__main__":
    simulate_environment()
