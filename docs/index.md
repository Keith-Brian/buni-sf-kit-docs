---
hide:
  - navigation
---

# Buni SF-Kit Firmware

The SF-Kit is a field sensor and irrigation system. Battery nodes read soil and climate sensors and send them over LoRa to a gateway. The gateway uploads each reading to the cloud over GSM and MQTT, and runs irrigation commands from the backend on its valve and pump relays.

```mermaid
flowchart LR
    subgraph field["In the field"]
        N1["Sensor node"]
        N2["Sensor node"]
        G["Gateway<br/>ESP32-S3 + SIM800L"]
        V["Valves V1 to V4<br/>and pump P1"]
    end
    B["MQTT broker"]
    BE["Backend and dashboard"]

    N1 -- "LoRa 433 MHz" --> G
    N2 -- "LoRa 433 MHz" --> G
    G -- "relays via PCF8574" --> V
    G <-- "GPRS, MQTT" --> B
    B <--> BE
```

<div class="grid cards" markdown>

-   :material-chip:{ .lg .middle } __Hardware__

    ---

    Pin maps for both boards, and the relay map on the PCF8574 expander.

    [:octicons-arrow-right-24: Hardware](hardware.md)

-   :material-router-wireless:{ .lg .middle } __Gateway firmware__

    ---

    Three FreeRTOS tasks, reconnect logic, and how irrigation is sequenced.

    [:octicons-arrow-right-24: Gateway](gateway/index.md)

-   :material-water-pump:{ .lg .middle } __Irrigation__

    ---

    Command validation, error codes, and the pump interlock.

    [:octicons-arrow-right-24: Irrigation](gateway/irrigation.md)

-   :material-sprout:{ .lg .middle } __Node firmware__

    ---

    Wake cycle, sensors, missing-sensor markers and deep sleep.

    [:octicons-arrow-right-24: Node](node.md)

-   :material-access-point:{ .lg .middle } __LoRa link__

    ---

    The 64-byte packet, field by field, and the ACK frame.

    [:octicons-arrow-right-24: LoRa link](protocols/lora.md)

-   :material-api:{ .lg .middle } __MQTT API__

    ---

    Topics and payloads, plus the interactive AsyncAPI reference.

    [:octicons-arrow-right-24: MQTT interface](protocols/mqtt.md)

</div>

## Versions

| Firmware | Version | Board | Repo |
| --- | --- | --- | --- |
| Gateway | 1.3.0 | ESP32-S3 DevKitM-1, SIM800L, SX1278, PCF8574 | `keith-brian/buni-gateway` (private) |
| Node | LoRa packet v2 | ESP32-S3 DevKitM-1, SX1278, AHT10, 7-in-1 soil probe | `keith-brian/buni-node` (private) |

!!! warning "Flash both together"
    Gateway 1.3.0 accepts only LoRa packet v2. It drops packets from older node firmware, with a log line saying to reflash the node.

## Data path

1. A node wakes every 3 to 4 minutes, reads its sensors and sends one 64-byte packet over LoRa.
2. The gateway checks the packet, ACKs the node straight away, and queues the reading.
3. The gateway publishes the reading to `devices/<node id>/telemetry` on the MQTT broker over SIM800 GPRS.
4. The backend sends START and STOP commands to `buni/v1/dev_809394/cmd`. The gateway answers on `ack` and reports progress on `state`.

Broker: `mqtt-middlreware.v2.iot.angazaelimu.com:1883`.
