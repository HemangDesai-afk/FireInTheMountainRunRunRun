import json
import time
import threading
import serial
import asyncio

class ArduinoInterface:
    def __init__(self, port='/dev/ttyACM0', baudrate=9600):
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
            # Send command to Arduino to request sensor data
            self.arduino.write(b'S\n')
            # Wait for response
            time.sleep(0.1)
            if self.arduino.in_waiting:
                response = self.arduino.readline().decode('utf-8').strip()
                try:
                    parsed_data = json.loads(response)
                    self.sensor_data = parsed_data
                except json.JSONDecodeError:
                    print(f"Failed to parse Arduino response: {response}")
        except Exception as e:
            print(f"Error reading sensors: {e}")
            
    def control_led(self, led_type, led_number, state):
        """Control LED state"""
        if not self.connected or not self.arduino:
            return False
            
        try:
            # Format: L,<type>,<number>,<state>
            # type: G for green, R for red
            # number: 0-3
            # state: 1 for on, 0 for off
            led_type_char = 'G' if led_type.lower() == 'green' else 'R'
            state_int = 1 if state else 0
            command = f"L,{led_type_char},{led_number},{state_int}\n"
            self.arduino.write(command.encode())
            return True
        except Exception as e:
            print(f"Error controlling LED: {e}")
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
            time.sleep(0.5)  # Read every 500ms
    
    def process_command(self, data):
        """Process commands from clients"""
        command = data.get('command')
        
        if command == 'get_sensors':
            return {
                "type": "sensor_data",
                "data": self.sensor_data
            }
        elif command == 'set_led':
            led_type = data.get('led_type')
            led_number = data.get('led_number')
            state = data.get('state')
            
            if led_type and led_number is not None and state is not None:
                success = self.control_led(led_type, led_number, state)
                return {
                    "type": "led_result",
                    "success": success
                }
            else:
                return {
                    "type": "error",
                    "message": "Missing led parameters"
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

async def initialize_arduino(port='/dev/ttyACM0'):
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