import json
import time
import threading
import serial
import asyncio

class ArduinoInterface:
    def __init__(self, port='/dev/ttyUSB0', baudrate=115200):  # Updated baudrate to match test.py
        self.port = port
        self.baudrate = baudrate
        self.arduino = None
        self.connected = False
        self.clients = set()
        self.sensor_data = {
            "flame": 0,
            "smoke": 0
        }
        self.is_running = False
        self.read_thread = None
        
    async def connect_arduino(self):
        """Connect to Arduino device"""
        try:
            self.arduino = serial.Serial(self.port, self.baudrate, timeout=1)
            print(f"Connected to Arduino on {self.port}")
            self.connected = True
            # Wait for Arduino to reset
            await asyncio.sleep(2)
            return True
        except serial.SerialException as e:
            print(f"Failed to connect to Arduino: {e}")
            self.connected = False
            return False
            
    def disconnect_arduino(self):
        """Disconnect from Arduino device"""
        if self.arduino and self.arduino.is_open:
            self.arduino.close()
            self.connected = False
            print("Disconnected from Arduino")
            
    def read_sensors(self):
        """Read sensor data from Arduino"""
        if not self.connected or not self.arduino:
            return
            
        try:
            if self.arduino.in_waiting:
                response = self.arduino.readline().decode('utf-8').strip()
                print(response)
                if response.startswith("FLAME"):
                    try:
                        parts = response.split(',')
                        flame = int(parts[0].split(':')[1])
                        smoke = int(parts[1].split(':')[1])
                        self.sensor_data = {
                            "flame": flame,
                            "smoke": smoke
                        }
                    except (IndexError, ValueError) as e:
                        print(f"Failed to parse Arduino response: {response}, Error: {e}")
        except Exception as e:
            print(f"Error reading sensors: {e}")
            
    def control_led(self, led_index, state):
        """Control individual LED state"""

        if not self.connected or not self.arduino:
            return False
            
        try:
            # Format: LEDindex:state\n (as in test.py)
            state_int = 1 if state else 0
            print(f"Sending command: LED{led_index}:{state_int}\n")
            command = f"LED{led_index}:{state_int}\n"
            self.arduino.write(command.encode())
            return True
        except Exception as e:
            print(f"Error controlling LED: {e}")
            return False
    
    def control_leds_from_list(self, led_list):
        """Control LEDs from a list of values (subtracting 5000)"""
        if not self.connected or not self.arduino:
            return False
            
        try:
            # Turn off all LEDs first
            for i in range(9):  # Assuming 9 LEDs as in test.py
                self.control_led(i, False)
            time.sleep(5)
            # Turn on specified LEDs
            red_leds = set(i for i in range(1,9, 2))
            for led_value in led_list:
                led_index = (led_value - 5000) * 2
                red_leds.discard(led_index+1)
                if 0 <= led_index <= 8:  # Ensure valid LED index
                    self.control_led(led_index, True)
            
            for red_led in red_leds:
                self.control_led(red_led, True)

            return True
        except Exception as e:
            print(f"Error controlling LEDs from list: {e}")
            return False
            
    def start_sensor_reading(self):
        """Start the sensor reading thread"""
        self.is_running = True
        self.read_thread = threading.Thread(target=self._sensor_loop)
        self.read_thread.daemon = True
        self.read_thread.start()
        
    def _sensor_loop(self):
        """Background thread to continuously read sensor data"""
        while self.is_running:
            self.read_sensors()
            time.sleep(0.1)  # Read more frequently for responsiveness
    
    def process_command(self, data):
        """Process commands from clients"""
        command = data.get('command')
        
        if command == 'get_sensors':
            return {
                "type": "sensor_data",
                "data": self.sensor_data
            }
        elif command == 'set_led':
            led_index = data.get('led_index')
            state = data.get('state')
            
            if led_index is not None and state is not None:
                success = self.control_led(led_index, state)
                return {
                    "type": "led_result",
                    "success": success
                }
            else:
                return {
                    "type": "error",
                    "message": "Missing led parameters"
                }
        elif command == 'set_leds_from_list':
            led_list = data.get('led_list', [])
            
            if led_list:
                success = self.control_leds_from_list(led_list)
                return {
                    "type": "led_result",
                    "success": success
                }
            else:
                return {
                    "type": "error",
                    "message": "Empty or missing led list"
                }
        else:
            return {
                "type": "error",
                "message": f"Unknown command: {command}"
            }
    
    def stop(self):
        """Stop the Arduino interface"""
        self.is_running = False
        if self.read_thread and self.read_thread.is_alive():
            self.read_thread.join(timeout=1.0)
        self.disconnect_arduino()

# Create a singleton instance to be used by FastAPI
arduino_interface = None

async def initialize_arduino(port='/dev/ttyUSB0'):
    """Initialize the Arduino interface as a singleton"""
    global arduino_interface
    
    if arduino_interface is None:
        arduino_interface = ArduinoInterface(port=port)
        connected = await arduino_interface.connect_arduino()
        if connected:
            arduino_interface.start_sensor_reading()
        return connected
    return arduino_interface.connected

def get_arduino_interface():
    """Get the Arduino interface singleton"""
    global arduino_interface
    return arduino_interface