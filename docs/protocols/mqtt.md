# MQTT interface

The gateway connects as `dev_809394` (client id = username = `GWAY_DEVICE_ID`), keep-alive 60 s, clean session. It publishes node telemetry per node, and uses its own topic tree for irrigation.

!!! abstract "Formal spec"
    Every message here is also described as a JSON Schema in the [MQTT API reference](api-reference.md), generated from [`asyncapi.yaml`](../asyncapi.yaml). Backend code can validate against it.

## Topics

| Topic | Direction | QoS | Retained | Content |
| --- | --- | --- | --- | --- |
| `devices/<node cloud id>/telemetry` | gateway to cloud | 0 | no | One node reading |
| `buni/v1/dev_809394/cmd` | cloud to gateway | 1 (subscribe) | must be no | START or STOP |
| `buni/v1/dev_809394/ack` | gateway to cloud | 0 | no | Accepted or rejected, per command |
| `buni/v1/dev_809394/state` | gateway to cloud | 0 | yes | Irrigation state and relay outputs |
| `buni/v1/dev_809394/status` | gateway to cloud | 0 | yes | Online on connect, offline by Last Will |

!!! info "No timestamps"
    No message carries `ts`. The gateway has no wall clock, so the backend stamps messages on receipt.

## Telemetry

Published once per node reading. Missing sensors are left out. Fields always appear in this order.

```json
{
  "v": 1,
  "device_id": "115057",
  "user_defined_id": "SCTN-B1-MD",
  "source": "115057",
  "project_id": 478471,
  "user_id": 433385,
  "boot": 14,
  "seq": 1042,
  "rssi": -72,
  "battery_voltage": 12.4,
  "battery_charge_level": 88,
  "battery_charging_state": "charging",
  "solar_voltage": 18.2,
  "solar_charge_level": 95,
  "temperature": 23.5,
  "humidity": 68.2,
  "soil_moisture": 72.4,
  "soil_temperature": 19.8,
  "soil_ph": 6.4,
  "ambient_light": 480,
  "npk_n": 14,
  "npk_p": 10,
  "npk_k": 12,
  "tds": 115
}
```

`boot`
:   Gateway reset counter, stored in flash.

`seq`
:   Readings since boot, wraps at 65535. With `boot`, lets the backend drop duplicates.

`rssi`
:   LoRa signal strength of that node's packet at the gateway, in dBm.

`battery_charging_state`
:   One of `charging`, `discharging`, `full`.

## Commands

=== "START"

    ```json
    {
      "v": 1,
      "command_id": "cmd_single_relay_01",
      "command": "START",
      "steps": [
        { "station_id": "stn_01", "terminal": "V1", "runtime_s": 10 },
        { "station_id": "stn_02", "terminal": "V2", "runtime_s": 10 }
      ],
      "gap_s": 0,
      "issued_at": "2026-10-12T10:00:00Z"
    }
    ```

    `terminal` is `V1` to `V4`. `gap_s` is optional (default 0). `issued_at` is accepted but not checked. Validation rules are on the [Irrigation](../gateway/irrigation.md#validation-and-error-codes) page.

=== "STOP"

    ```json
    {
      "v": 1,
      "command_id": "cmd_fpk77f",
      "command": "STOP",
      "reason": "user_stop",
      "issued_at": "2026-10-19T16:51:48.007+03:00"
    }
    ```

    `reason` is accepted and ignored. Unknown fields in any command are skipped by the parser.

!!! warning "Rules for the backend"
    - Publish with **Retain off**. A retained command is replayed by the broker on every reconnect.
    - Use a **new `command_id`** every time. A repeated id only gets its original ACK back, and nothing runs.
    - Build payloads with a **JSON library**, not string joins. A missing comma between steps makes the gateway drop the command with no ACK.
    - **Never retry a START** after an ACK timeout. A late START could double-water a field.

## ACK

=== "Accepted"

    ```json
    {"v":1,"device_id":"dev_809394","command_id":"cmd_single_relay_01","status":"accepted"}
    ```

=== "Rejected"

    ```json
    {"v":1,"device_id":"dev_809394","command_id":"cmd_x","status":"rejected","error":"UNKNOWN_TERMINAL"}
    ```

A command with broken JSON or no `command_id` gets no ACK, because there is no id to answer.

## State

Published on every change, every 30 s while running, and once on every connect.

=== "Running"

    ```json
    {
      "v": 1,
      "device_id": "dev_809394",
      "state": "running",
      "station_id": "stn_01",
      "terminal": "V1",
      "remaining_s": 10,
      "step": 1,
      "steps_total": 2,
      "sequence_remaining_s": 20,
      "last_command_id": "cmd_single_relay_01",
      "outputs": { "V1": 1, "V2": 0, "V3": 0, "V4": 0, "P1": 1 }
    }
    ```

=== "Idle"

    ```json
    {
      "v": 1,
      "device_id": "dev_809394",
      "state": "idle",
      "last_command_id": "cmd_single_relay_01",
      "last_stop_reason": "timer_expired",
      "outputs": { "V1": 0, "V2": 0, "V3": 0, "V4": 0, "P1": 0 }
    }
    ```

| Field | Values |
| --- | --- |
| `state` | `idle`, `running`, `transitioning` (a gap between steps), `fault` |
| `step` | Current step, 1-based. While transitioning, the upcoming step. |
| `remaining_s` | Seconds left in the step, or in the gap while transitioning |
| `last_stop_reason` | `timer_expired`, `stop_command`, `fault`, `reboot` |

## Status

=== "Online"

    ```json
    {"v":1,"device_id":"dev_809394","online":true,"firmware_version":"1.3.0"}
    ```

=== "Last Will"

    ```json
    {"v":1,"device_id":"dev_809394","online":false}
    ```

    Published retained by the broker if the gateway drops without a clean disconnect.
