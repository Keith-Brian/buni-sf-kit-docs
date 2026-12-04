# Open items

The firmware builds and passes its host tests, but these points still need a check on hardware or a decision with the backend team.

## Verify on hardware

- [ ] **Soil register order.** The code reads temperature at register 0 and moisture at 1. Many 7-in-1 probes use the reverse. In damp soil at room temperature, `soilT` near 30 to 40 with `soilM` near 20 means they are swapped.
- [ ] **Battery range.** Charge level assumes one Li-ion cell (3.0 to 4.2 V). The backend example shows 12.4 V. A 12 V battery needs new `BATTERY_*` values and dividers.
- [ ] **ADC dividers** (2.0) against a multimeter on each board.
- [ ] **Relay click at power-up**, from the PCF8574 starting with every pin HIGH.
- [ ] **Pump spin-down time.** Raise `PUMP_STOP_SETTLE_MS` if 1 s is not enough for the pressure to drop.

## Confirm with the backend team

- [ ] **Broker account.** `dev_809394` with the API key as password is still unconfirmed.
- [ ] **Broker ACL.** `dev_809394` must be allowed to publish `devices/+/telemetry` and to read its own `cmd`. A blocked publish is dropped silently, and the gateway still logs it as sent.
- [ ] **No `ts`.** The backend stamps on receipt. Readings buffered during a GSM outage (up to 20) get stamped late.
- [ ] **No `issued_at` check.** The backend must never publish commands with Retain on, and must not retry a START after an ACK timeout.
- [ ] **`battery_charging_state` values.** The gateway sends `charging`, `discharging` and `full`.
- [ ] **`ambient_light` units.** It is a percentage of the sensor's range, not lux.

## Known limits

- **Publishes are QoS 0.** PubSubClient cannot publish at QoS 1. The fix is a switch to the 256dpi `MQTT` library.
- **Pump waits count inside `runtime_s`**, so each step pumps about 2 s less than its runtime.
- **Node ids are edited by hand.** Each node's `NODE_CLOUD_ID` and `NODE_DEVICE_ID` are set in `config.h` before flashing. With more nodes, a PlatformIO environment per node would keep them in the repo.
- **Rotate credentials.** The MQTT password and API key were shared in chat during development. Rotate them before field deployment.
