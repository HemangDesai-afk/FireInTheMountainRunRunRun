import serial
import time

# Change 'COM3' to match your Arduino's serial port
arduino = serial.Serial('/dev/ttyUSB0', 115200, timeout=1)
time.sleep(2)  # Give Arduino time to reset

def send_led_command(index, state):
    print(f"Sending command: LED{index}:{1 if state else 0}\n")
    command = f"LED{index}:{1 if state else 0}\n"
    arduino.write(command.encode())

def set_all_leds(state):
    for i in range(9):  # LEDs connected from pin 2 to 10 (index 0 to 8)
        send_led_command(i, state)
    time.sleep(50)

while True:
    try:
        line = arduino.readline().decode('utf-8').strip()
        if line.startswith("FLAME"):
            parts = line.split(',')
            flame = int(parts[0].split(':')[1])
            smoke = int(parts[1].split(':')[1])
            print(f"Flame: {flame}, Smoke: {smoke}")

            if flame == 0 or smoke == 0:
                set_all_leds(True)  # Turn ON all LEDs
            else:
                pass
                #set_all_leds(False)  # Turn OFF all LEDs
    except Exception as e:
        print("Error:", e)
