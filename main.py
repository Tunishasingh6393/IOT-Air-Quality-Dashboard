#!/usr/bin/env python3
"""
Main entry executor for the IoT Air Quality and Pollution Simulation.
This file allows students to run a single test session easily on their machine,
and demonstrates a ready-to-run file for placement portfolios.
"""

import os
import sys
from python_simulation.sim_exporter import simulate_environment

def main():
    print("Initializing IoT Simulation Suite...")
    print("Root Workspace Path:", os.getcwd())
    
    # Run the generator
    try:
        # Create data directory
        os.makedirs("./data", exist_ok=True)
        os.makedirs("./reports", exist_ok=True)
        
        # Call simulation
        simulate_environment()
        
        # Generate some sample statistics report
        generate_summary_report()
        
    except KeyboardInterrupt:
        print("\n[INFO] Simulation interrupted by user. Exited cleanly.")
    except Exception as e:
        print(f"\n[ERROR] An unexpected error occurred: {e}", file=sys.stderr)

def generate_summary_report():
    print("\nGenerating final summary report...")
    report_path = "./reports/summary_report.txt"
    log_file = "./data/air_quality_log.csv"
    
    if not os.path.exists(log_file):
        print("[WARNING] No log data found to compute summary reporting!")
        return

    try:
        with open(log_file, "r") as f:
            reader = list(csv.reader(f))
            headers = reader[0]
            rows = reader[1:]
            
        total_readings = len(rows)
        if total_readings == 0:
            return
            
        avg_temp = sum(float(r[1]) for r in rows) / total_readings
        avg_humid = sum(float(r[2]) for r in rows) / total_readings
        avg_co2 = sum(float(r[3]) for r in rows) / total_readings
        avg_pm25 = sum(float(r[5]) for r in rows) / total_readings
        max_aqi = max(int(r[7]) for r in rows)
        
        # Write report
        with open(report_path, "w") as rf:
            rf.write("=====================================================\n")
            rf.write("          IoT AIR MONITORING PROJECT SUMMARY REPORT   \n")
            rf.write("=====================================================\n")
            rf.write(f"Report Generated: {time.strftime('%Y-%m-%d %H:%M:%S')}\n")
            rf.write(f"Total Log Records Sampled: {total_readings}\n\n")
            rf.write("KEY STATISTICAL ANALYTICS OVERVIEW:\n")
            rf.write(f"- Ambient Avg Temperature: {avg_temp:.2f} °C\n")
            rf.write(f"- Ambient Avg Humidity: {avg_humid:.2f} %\n")
            rf.write(f"- Avg Carbon Dioxide (CO2): {avg_co2:.2f} ppm\n")
            rf.write(f"- Avg Fine Particulates (PM2.5): {avg_pm25:.2f} ug/m3\n")
            rf.write(f"- Peak Recorded Air Quality Index (AQI): {max_aqi} \n")
            rf.write("\nPOLLUTION EXPOSURE RISK EVALUATION:\n")
            if max_aqi > 150:
                rf.write("STATUS ALERT: Highly hazardous intervals detected! Immediate action is recommended.\n")
            else:
                rf.write("STATUS NORMAL: Baseline concentrations are within healthy ranges.\n")
            rf.write("=====================================================\n")
            
        print(f"SUCCESS: Written summary report to: {report_path}")
    except Exception as e:
        print(f"Error parsing report calculations: {e}")

import csv
import time

if __name__ == "__main__":
    main()
