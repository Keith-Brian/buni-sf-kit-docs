# Gateway firmware

The gateway runs three FreeRTOS tasks that hand work to each other through queues. Only the MQTT task touches the SIM800, so a slow network never delays valve timing or LoRa ACKs.

```mermaid
flowchart LR
    N["Sensor nodes"] <-->|"packet up, ACK back"| L
    subgraph core1["Core 1"]
        L["LoRa task<br/>priority 3"]
        I["Irrigation task<br/>priority 2"]
    end
    subgraph core0["Core 0"]
        M["MQTT task<br/>priority 2<br/>only modem user"]
    end
    L -->|"telemetry queue<br/>up to 20"| M
    M -->|"cmd queue"| I
    I -->|"outbox<br/>ACK and state"| M
    I --> R["Relays via PCF8574"]
    M <-->|"SIM800 GPRS"| B["MQTT broker"]
```

## The three tasks

| Task | Core | Job |
| --- | --- | --- |
| LoRa | 1 | Receives node packets, checks size, version and id, ACKs the node at once, queues the reading |
| Irrigation | 1 | Validates START and STOP, times each step on `millis()`, sequences the pump and valves |
| MQTT | 0 | Owns the modem. Connects, reconnects, publishes ACK and state first, then one telemetry reading per pass |

Why three tasks: SIM800 calls can block for up to a minute while the modem searches for network. Only the MQTT task waits. The irrigation task keeps timing valves, and the LoRa task keeps ACKing nodes, whatever the network is doing.

## Boot order

1. All relays off through the PCF8574, before anything else.
2. Serial on, modem held off, boot counter incremented in flash.
3. LoRa radio started, irrigation state set to `idle` with reason `reboot`.
4. MQTT topics, queues and a 1024-byte buffer prepared.
5. The three tasks start.

## Staying connected

When the link is down, the MQTT task brings up what is missing, in order:

1. Modem power
2. Network registration
3. GPRS
4. MQTT session

A failed attempt waits 5 s, then 10, 20, 40, and at most 60 s. After 5 failures in a row the modem is powered off and started from scratch.

On every connect the gateway:

- subscribes to `cmd`
- publishes `status` with `online: true`
- publishes a fresh `state`

The Last Will is registered at connect time. If the gateway drops without a clean disconnect, the broker publishes `online: false` for it.

## Memory

- No Arduino `String` objects anywhere.
- Every outgoing message (telemetry, ACK, state, status) is written by a fixed-buffer JSON writer. No heap use. A message that does not fit is reported as an error, never cut short.
- ArduinoJson is used only to parse commands, with a filter that keeps just the fields the firmware needs. Fields like `issued_at` and `reason` are skipped without using memory.

!!! danger "Do not remove `TINY_GSM_YIELD_MS 2`"
    It is defined at the top of `src/gsm_manager.cpp`. Without it, TinyGSM busy-waits during a long GPRS attach, core 0 never idles, and the task watchdog reboots the gateway in a loop:

    ```
    E (29193) task_wdt: Task watchdog got triggered.
    E (29193) task_wdt:  - IDLE0 (CPU 0)
    E (29193) task_wdt: CPU 0: MQTT Service
    ```
