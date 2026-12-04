# Changelog

Newest first.

## Gateway

| Version | Changes |
| --- | --- |
| 1.3.0 | Back to the original irrigation payload: commands name V1 to V4, the pump is firmware-controlled. Pump interlock: pump off before every valve change, on again after. `PUMP_AVAILABLE` switch for sites with no pump. |
| 1.2.0 | Telemetry moved to `devices/<node id>/telemetry` with `user_defined_id`, `project_id`, `user_id`, charge levels and charging state. LoRa packet v2. All uplink JSON written by a fixed-buffer writer, no heap, no `String`. Command parsing filtered. |
| 1.1.x | Relays moved to a PCF8574 expander, active-high for ULN2003 drivers, with fault detection. `ts` and `issued_at` checks removed (no wall clock). Watchdog reboot loop fixed (`TINY_GSM_YIELD_MS 2`). |
| 1.1.0 | HTTP replaced by MQTT for uplink and downlink. Three-task design. START and STOP with validation, ACK, state and status topics. Offline telemetry buffer. Fixed: MQTT buffer stuck at 256 bytes, modem never powered back on after a drop, unchecked LoRa packet size, two tasks sharing the modem. |

## Node

| Version | Changes |
| --- | --- |
| Packet v2 | 64-byte packet with `proto_ver`, `cloud_device_id`, whole-percent charge levels, charging state, 16-bit N, P and K. |
| Packet v1 fixes | Missing sensors sent as markers instead of 0. LoRa CRC on. Power pins held LOW in deep sleep. AHT10 power-up delay. Calibrated ADC readings. Hardware RNG for backoff and jitter. TDS converted to ppm. |
