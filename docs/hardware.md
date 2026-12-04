# Hardware

Both boards use the ESP32-S3 DevKitM-1 with the same pin plan. The one difference is the LoRa reset pin.

## Pin map

| Function | Gateway GPIO | Node GPIO |
| --- | --- | --- |
| RGB LED | 4 | 4 |
| Light sensor ADC (TEMT6000) | 5 | 5 |
| Solar ADC | 6 | 6 |
| Battery ADC | 7 | 7 |
| I2C SDA / SCL | 8 / 9 | 8 / 9 |
| LoRa CS / SCK / MOSI / MISO / DIO0 | 10 / 12 / 11 / 13 / 14 | 10 / 12 / 11 / 13 / 14 |
| LoRa RST | **1** | **48** |
| UART TX / RX | 17 / 18 (SIM800L, 9600 baud) | 17 / 18 (Modbus, 9600 baud) |
| GSM reset | 48 | none |
| 12 V rail enable | 15 (GSM module) | 15 (soil probe) |
| 3 V modules enable | 16 | 16 |
| Mains power sense | 2 | none |
| Provision button | 0 | none |

## Relay outputs (gateway)

The relays sit behind a PCF8574 I/O expander at I2C address `0x20` (A0 to A2 tied to GND), on SDA 8 and SCL 9 at 100 kHz. Each relay is driven through a ULN2003, so a HIGH pin turns the relay on (`RELAY_ACTIVE_LOW 0`).

| Expander pin | Relay | Name in commands | Drives |
| --- | --- | --- | --- |
| P0 | RELAY1 | P1 | Pump (firmware-controlled only) |
| P1 | RELAY2 | V1 | Valve 1 |
| P2 | RELAY3 | V2 | Valve 2 |
| P3 | RELAY4 | V3 | Valve 3 |
| P4 | RELAY5 | V4 | Valve 4 |
| P5 to P7 | none | none | Unused, held HIGH |

Useful expander bytes when probing the bus:

| Situation | Byte |
| --- | --- |
| Every relay off | `0xE0` |
| V1 open, pump on | `0xE3` |
| V2 open, pump on | `0xE5` |
| V1 only (no pump fitted) | `0xE2` |

!!! warning "Relays can click at power-up"
    The PCF8574 powers up with every pin HIGH. With ULN2003 drivers, the relays can switch on for about a second at power-up, until `valve_init()` writes them off.

    If that matters for your pump, use an MCP23008 instead, with a 10 kΩ pull-down on each ULN2003 input. It starts with every pin as an input, so the relays stay off until the firmware drives them.

!!! tip "Different relay board?"
    If a LOW pin turns your relays on, set `RELAY_ACTIVE_LOW 1`. If your wiring uses other expander pins, change `RELAY1_PIN` to `RELAY5_PIN`. Nothing else needs to change. See [Configuration](configuration.md).
