# Node firmware

The node does all its work in `setup()` and then deep sleeps. Every wake is one full cycle: power up, read, send, sleep. `loop()` is never reached.

## Wake cycle

```mermaid
flowchart LR
    W["Wake"] --> P["Power rails on<br/>sensors settle 2 s"]
    P --> L{"LoRa starts?"}
    L -- no --> S
    L -- yes --> R["Read sensors"]
    R --> T["Send, wait for ACK<br/>up to 3 tries"]
    T --> S["Rails off, pins held LOW<br/>sleep 180 to 240 s"]
    S --> W
```

1. Release the deep-sleep hold on the power pins. 12 V rail on, wait 100 ms. 3 V rail on, wait 50 ms.
2. Start I2C and the AHT10, start Modbus, then wait 2000 ms for the soil probe to settle.
3. Start LoRa with CRC on. If LoRa fails, go straight to sleep.
4. Fill the packet with missing markers, then read each sensor over them. A sensor that fails stays marked missing.
5. Send with backoff and wait for the ACK. See [LoRa link](protocols/lora.md).
6. LoRa to sleep, both rails off, power pins held LOW, then deep sleep for 180 s plus a random 0 to 60 s.

The random jitter and the random backoff both use the ESP32 hardware RNG, so nodes drift apart and rarely transmit at the same time.

## Sensors

| Sensor | Interface | Fields | Notes |
| --- | --- | --- | --- |
| Battery and solar | ADC 7 and 6 | voltages, charge levels, charging state | 16 samples, factory ADC calibration, × 2.0 divider |
| AHT10 | I2C | `dht_temperature`, `dht_humidity` | Not polled if missing at power-up |
| TEMT6000 | ADC 5 | `ambient_light` | Percent of ADC full scale, not lux |
| 7-in-1 soil probe | Modbus RTU, address 1, 9600 baud | moisture, temperature, pH, N, P, K, TDS | 8 holding registers from `0x0000`, 3 tries 200 ms apart |

Soil registers as read:

| Register | Value | Scaling |
| --- | --- | --- |
| 0 | Temperature | ÷ 10, signed |
| 1 | Moisture | ÷ 10 |
| 2 | EC | TDS = EC × `TDS_FACTOR` (0.5) |
| 3 | pH | ÷ 10 |
| 4 / 5 / 6 | N / P / K | as read, mg/kg |
| 7 | Salinity | unused |

!!! warning "Check the soil register order"
    Many 7-in-1 probes put moisture at register 0 and temperature at 1, the reverse of the code. In damp soil at room temperature, `soilT` near 30 to 40 with `soilM` near 20 means they are swapped. The fix is swapping buffer indexes 0 and 1 in `read_soil_7in1()`.

## Charge level and state

- **Battery level** = (V − 3.0) ÷ (4.2 − 3.0), clamped to 0 to 100 %. This assumes one Li-ion cell.
- **Solar level** = V ÷ 5.0, clamped to 0 to 100 %.
- **Charging state.** No charger status pin is wired, so it comes from the two voltages:

| Condition | State |
| --- | --- |
| Solar ≥ battery + 0.5 V, battery ≥ 4.15 V | `full` |
| Solar ≥ battery + 0.5 V | `charging` |
| Anything else | `discharging` |

## Fixes made in this version

- LoRa CRC enabled. Corrupted packets of the right length used to be uploaded as real data.
- Power-enable pins held LOW through deep sleep. Before, they floated and the sensor rails could stay on, draining the battery.
- AHT10 given its power-up delay before first use.
- Battery and solar voltages use the factory ADC calibration. The old raw ÷ 4095 × 3.3 formula read high.
- `randomSeed()` removed, so `random()` uses the hardware RNG.
- Failed sensors sent as missing markers, never as 0.
- N, P and K widened to 16 bit, so readings above 254 mg/kg are no longer clipped.
