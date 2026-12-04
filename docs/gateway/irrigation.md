# Irrigation

A START runs up to 8 valve steps in order, each for its `runtime_s`. The whole command is checked before any relay moves, and the pump never runs while every valve is closed.

## Validation and error codes

Checks run in this order. The first failure decides the ACK.

| Check | Result |
| --- | --- |
| JSON does not parse, or `command_id` missing or 64+ characters | Dropped, no ACK |
| `command_id` seen in the last 8 commands | Original ACK sent again, nothing else happens |
| `v` is not 1, or `command` is not START or STOP | `BAD_PAYLOAD` |
| `steps` missing or empty | `BAD_PAYLOAD` |
| More than 8 steps | `SEQUENCE_TOO_LONG` |
| `gap_s` not a whole number, or outside 0 to 300 | `BAD_PAYLOAD` |
| `station_id` missing, empty or 24+ characters | `BAD_PAYLOAD` |
| `terminal` not V1 to V4 (P1 included) | `UNKNOWN_TERMINAL` |
| `runtime_s` missing, not a whole number, or outside 1 to 3600 | `INVALID_RUNTIME` |
| Runtimes plus gaps over 4 h | `SEQUENCE_TOO_LONG` |
| Relay expander not answering | `HARDWARE_FAULT` |

!!! info "`STALE_COMMAND` is never sent"
    It is still defined, but the gateway has no wall clock and does not check `issued_at`. The backend is responsible for never sending stale commands.

## Sequence

```mermaid
flowchart LR
    idle(["idle"]) -->|"START accepted"| running(["running"])
    running -->|"step ends, gap_s above 0"| trans(["transitioning"])
    trans -->|"gap ends"| running
    running -->|"last step ends"| idle
```

| From | Event | To | `last_stop_reason` |
| --- | --- | --- | --- |
| boot | power on or reset | `idle` | `reboot` |
| `idle` | START accepted | `running` | |
| `running` | step ends, `gap_s` 0 | `running` (next valve) | |
| `running` | step ends, `gap_s` above 0 | `transitioning` | |
| `transitioning` | gap ends | `running` | |
| `running` | last step ends | `idle` | `timer_expired` |
| any | STOP | `idle` | `stop_command` |
| `running` or `transitioning` | relay expander stops answering | `fault` | `fault` |
| `fault` | expander answers again | `idle` | `fault` |

- A new START while one is running replaces it.
- Step times use `millis()`, so a clock change never stretches or shortens watering.
- The open valve prints to serial every 5 s:

```
[RELAY] V1 open | station stn_01 | step 1/2 | 5 s left | sequence 15 s left
```

## Pump interlock

All valves branch off one pump. Closing every valve with the pump running builds pressure that can burst the line, so every change follows a fixed order. This applies with `PUMP_AVAILABLE 1`.

```mermaid
sequenceDiagram
    participant P as Pump P1
    participant A as Valve V1
    participant B as Valve V2
    Note over P,B: Step 1 running: V1 open, pump on
    Note over P: 1. Pump OFF
    Note over P,B: wait 1 s for the pressure to drop
    Note over B: 2. V2 OPEN
    Note over A: 3. V1 CLOSED
    Note over P,B: wait 1 s
    Note over P: 4. Pump ON
    Note over P,B: Step 2 running: V2 open, pump on
```

| Event | Relay order |
| --- | --- |
| Step starts from idle or after a gap | Valve open, wait 1 s, pump on |
| Station change with `gap_s` 0 | Pump off, wait 1 s, next valve open, previous valve closed, wait 1 s, pump on |
| Gap starts, sequence ends, STOP | Pump off, wait 1 s, all valves closed |

The next valve opens before the previous one closes, so there is always an open path, even for pressure left in the line while the pump spins down.

!!! note "The waits count inside `runtime_s`"
    The waits are `PUMP_STOP_SETTLE_MS` and `PUMP_START_DELAY_MS`, 1 s each. A 10 s step with a station change pumps for about 8 s. Raise `PUMP_STOP_SETTLE_MS` if your pump takes longer to spin down.

## No pump fitted

With `PUMP_AVAILABLE 0`, relay P1 is never driven. At a station change the next valve opens, then the previous one closes `VALVE_OVERLAP_MS` (1 s) later, so the line is never fully shut. The state message still lists `P1`, always 0.

On boot the serial log says which mode is active:

```
[INIT] Pump available (P1 sequenced around every valve change)
[INIT] Pump not fitted (valves only)
```

## Faults and reboots

- The expander is probed every 5 s while running, and every relay write is checked.
- On failure, all relays are switched off (if the bus allows), the state becomes `fault` with `last_stop_reason: fault`, and STARTs are rejected with `HARDWARE_FAULT`.
- The expander is probed again every 5 s. When it answers, every relay is forced off and the state returns to `idle`.
- At boot every relay is off before anything else runs. A run cut short by a power loss is never resumed.

!!! tip "Tested on every byte"
    The host tests record every byte written to the expander. One test runs a 4-station sequence, a sequence with gaps, a START that replaces a running one, and a STOP, then fails if the pump bit is ever set while all valve bits are clear.
