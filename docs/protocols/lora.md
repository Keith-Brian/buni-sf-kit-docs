# LoRa link

Each node sends one 64-byte binary packet per wake and waits for an 18-byte ACK. Both sides run 433 MHz, sync word `0xA5`, with the LoRa CRC enabled.

```mermaid
sequenceDiagram
    participant N as Node
    participant G as Gateway
    Note over N: random backoff 0.5 to 2 s
    N->>G: data packet (64 bytes)
    G->>G: check size, version, cloud id
    G->>N: ACK (18 bytes)
    G->>G: queue reading for MQTT
    Note over N: sleep
```

## Data packet, protocol v2

`lora_payload_t` is a packed little-endian struct, defined identically in both projects. A `static_assert` on each side stops the build if its size is not 64 bytes.

| Offset | Field | Type | Unit | Cloud key |
| --- | --- | --- | --- | --- |
| 0 | `proto_ver` | uint8 | always 2 | none |
| 1 | `cloud_device_id` | uint32 | platform id, e.g. 115057 | `device_id`, `source` |
| 5 | `node_device_id` | char[16] | label, null-terminated | `user_defined_id` |
| 21 | `solar_voltage` | float | V | `solar_voltage` |
| 25 | `battery_voltage` | float | V | `battery_voltage` |
| 29 | `solar_charge_level` | uint8 | 0 to 100 % | `solar_charge_level` |
| 30 | `battery_charge_level` | uint8 | 0 to 100 % | `battery_charge_level` |
| 31 | `battery_charging_state` | uint8 | 0 unknown, 1 charging, 2 discharging, 3 full | `battery_charging_state` |
| 32 | `dht_temperature` | float | °C | `temperature` |
| 36 | `dht_humidity` | float | % RH | `humidity` |
| 40 | `soil_moisture` | float | % | `soil_moisture` |
| 44 | `soil_temperature` | float | °C | `soil_temperature` |
| 48 | `soil_ph` | float | pH | `soil_ph` |
| 52 | `ambient_light` | float | 0 to 100 % | `ambient_light` |
| 56 | `npk_n` | uint16 | mg/kg | `npk_n` |
| 58 | `npk_p` | uint16 | mg/kg | `npk_p` |
| 60 | `npk_k` | uint16 | mg/kg | `npk_k` |
| 62 | `tds` | uint16 | ppm | `tds` |

!!! danger "Change both structs together"
    The node and the gateway each define this struct. Any change to a field, its type or its order must be made on both sides, with `LORA_PROTO_VER` bumped, and both flashed together.

## Missing sensors

A sensor that fails is sent as a marker, never as 0. The gateway leaves that key out of the cloud message, so a dead sensor never shows up as a real reading of 0 °C or pH 0.

| Field type | Marker |
| --- | --- |
| float | `NAN` |
| charge levels (uint8) | `0xFF` |
| charging state | `0` (unknown) |
| N, P, K, TDS (uint16) | `0xFFFF`. Real values clamp at 65534. |

## ACK

18 bytes, gateway to node:

| Offset | Content |
| --- | --- |
| 0 | `0xA5` |
| 1 to 16 | The node's `node_device_id`, echoed unchanged |
| 17 | `0x01` |

The node ignores any packet that is not exactly 18 bytes or not addressed to its own label. The gateway sends the ACK before queueing the reading, so the node can sleep straight away.

## What the gateway drops

- Any packet that is not exactly 64 bytes
- `proto_ver` other than 2 (logged: reflash the node)
- `cloud_device_id` of 0 (logged: node has no cloud id set)

## Retries

The node tries up to 3 times (`LORA_MAX_RETRIES`). Before each try it waits a random 500 ms to 2000 × attempt ms, then waits up to 3000 ms (`LORA_ACK_TIMEOUT_MS`) for the ACK. After 3 failed tries the reading is lost and the node goes back to sleep.
