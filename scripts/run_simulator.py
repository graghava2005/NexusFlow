"""
NexusFlow Standalone IoT Simulator Script
Allows running virtual sensors directly from CLI or external processes.
"""
import asyncio
import sys
import os

# Add backend directory to path
backend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
sys.path.insert(0, backend_path)

from app.simulator.device_simulator import simulator
from app.database.init_db import init_db

async def main():
    print("=" * 60)
    print("NexusFlow Virtual IoT Simulator Standalone Runner")
    print("=" * 60)
    print("Initializing Database & Seeding Devices...")
    init_db()
    
    print("\nStarting continuous multi-sensor telemetry generation (3s ticks)...")
    print("Press Ctrl+C to stop simulation at any time.\n")
    
    simulator.start()
    try:
        while True:
            await asyncio.sleep(5)
            status = simulator.get_status()
            print(f"[Simulator Tick] Generated {status['total_generated']} readings across 5 virtual devices...")
    except KeyboardInterrupt:
        print("\nStopping simulator...")
        simulator.stop()
        print("Simulator stopped.")

if __name__ == "__main__":
    asyncio.run(main())
