import serial
import time

arduino = serial.Serial(port='/dev/ttyUSB0', baudrate=9600, timeout=1)  # Change 'COM3' accordingly

def read_sensor():
    if arduino.in_waiting > 0:
        data = arduino.readline().decode('utf-8').strip()
        return data
    return None

while True:
    value = read_sensor()
    if value is not None:
        print("Proximity:", value)
    time.sleep(0.1)
