# Configuration

All settings live in `include/config.h` in each project, except the MQTT password, which lives in the gateway's `include/secrets.h`.

## Gateway

### Identity and network

| Setting | Value | What it does |
| --- | --- | --- |
| `GWAY_DEVICE_ID` | `"dev_809394"` | MQTT client id, username and topic id. Must match the broker account. |
| `FW_VERSION` | `"1.3.0"` | Sent in the status message |
| `GSM_APN` / `GSM_USER` / `GSM_PASS` | `safaricom` / `saf` / `data` | GPRS bearer |
| `CLOUD_PROJECT_ID` / `CLOUD_USER_ID` | 478471 / 433385 | Copied into every telemetry message |
| `MQTT_BROKER` / `MQTT_PORT` | `mqtt-middlreware.v2.iot.angazaelimu.com` / 1883 | Broker address |
| `TELEMETRY_TOPIC_FMT` | `devices/%lu/telemetry` | Per-node telemetry topic |
| `MQTT_MAX_PACKET` | 1024 | MQTT buffer, bytes |
| `MQTT_BACKOFF_MIN_MS` / `MAX_MS` | 5000 / 60000 | Reconnect wait, doubling each failure |
| `GSM_POWER_CYCLE_AFTER` | 5 | Failed bring-ups in a row before a full modem power cycle |
| `TELEMETRY_QUEUE_LEN` | 20 | Readings held while offline. Oldest dropped when full. |

### Relays and pump

| Setting | Value | What it does |
| --- | --- | --- |
| `PCF8574_ADDR` | `0x20` | Relay expander I2C address |
| `RELAY1_PIN` to `RELAY5_PIN` | 0 to 4 | Expander bit for P1, V1, V2, V3, V4 |
| `RELAY_ACTIVE_LOW` | 0 | 0 for ULN2003 drivers (HIGH = on) |
| `PUMP_AVAILABLE` | 1 | 1 = pump sequenced around valve changes, 0 = valves only |
| `PUMP_STOP_SETTLE_MS` / `PUMP_START_DELAY_MS` | 1000 / 1000 | Pump interlock waits |
| `VALVE_OVERLAP_MS` | 1000 | Valve overlap when there is no pump |

### Irrigation limits

| Setting | Value | What it does |
| --- | --- | --- |
| `IRG_MAX_STEPS` | 8 | Steps per START |
| `IRG_RUNTIME_MIN_S` / `MAX_S` | 1 / 3600 | Allowed `runtime_s` |
| `IRG_GAP_MAX_S` | 300 | Largest `gap_s` |
| `IRG_SEQUENCE_MAX_S` | 14400 | Runtimes plus gaps, 4 h |
| `IRG_STATE_INTERVAL_MS` | 30000 | State publish period while running |
| `IRG_DEDUPE_DEPTH` | 8 | Remembered `command_id`s |

### Secrets

`include/secrets.h` holds `MQTT_USERNAME` (set to `GWAY_DEVICE_ID`) and `MQTT_PASSWORD`.

!!! danger "Never commit `secrets.h`"
    It is in `.gitignore`. On a fresh clone, copy `include/secrets.example.h` to `include/secrets.h` and fill in the password. The build fails without it.

## Node

Set `NODE_CLOUD_ID` and `NODE_DEVICE_ID` for each unit before flashing.

| Setting | Value | What it does |
| --- | --- | --- |
| `NODE_CLOUD_ID` | 115057 | Platform device id. **Set per unit.** |
| `NODE_DEVICE_ID` | `"SCTN-B1-MD"` | Label, sent as `user_defined_id`. **Set per unit**, max 15 characters. |
| `SLEEP_SECONDS` / `SLEEP_JITTER_SEC` | 180 / 60 | Sleep between readings, plus random jitter |
| `LORA_ACK_TIMEOUT_MS` / `LORA_MAX_RETRIES` | 3000 / 3 | ACK wait and send attempts |
| `SOLAR_DIVIDER_RATIO` / `BATTERY_DIVIDER_RATIO` | 2.0 / 2.0 | ADC voltage dividers. Calibrate per board. |
| `BATTERY_MIN_VOLTAGE` / `MAX` / `FULL` | 3.0 / 4.2 / 4.15 V | Battery percent range and full threshold |
| `SOLAR_MAX_VOLTAGE` | 5.0 V | 100 % solar |
| `CHARGE_SOLAR_MARGIN_V` | 0.5 V | Solar above battery by this much means charging |
| `TDS_FACTOR` | 0.5 | EC to ppm. 1.0 sends raw EC. |
| `MODBUS_SENSOR_ADDR` | 1 | Soil probe address |
| `SOIL_SENSOR_WARMUP_MS` | 2000 | Probe settle time after power-up |
