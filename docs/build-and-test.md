# Build and test

Both projects are PlatformIO projects with one environment, `esp32-s3-devkitm-1`. Libraries are pinned in `platformio.ini` and download on the first build.

## Build and flash

Run from the project folder.

=== "Windows"

    If `pio` is not found, PlatformIO was installed by the VS Code extension. Use its own copy:

    ```powershell
    $pio = "$env:USERPROFILE\.platformio\penv\Scripts\pio.exe"
    & $pio run -e esp32-s3-devkitm-1
    & $pio run -e esp32-s3-devkitm-1 -t upload
    & $pio device monitor
    ```

=== "Linux and macOS"

    ```bash
    ~/.platformio/penv/bin/pio run -e esp32-s3-devkitm-1
    ~/.platformio/penv/bin/pio run -e esp32-s3-devkitm-1 -t upload
    ~/.platformio/penv/bin/pio device monitor
    ```

??? failure "Stuck on \"Resolving dependencies\" with `LockFileTimeoutError`"
    Another PlatformIO process left a lock behind.

    1. Close every VS Code window.
    2. Delete the `*.lock` files under `.platformio` in your home folder.
    3. Delete the project's `.pio` folder.
    4. Build again from the terminal before reopening VS Code.

??? failure "`Unable to resolve configuration with compilerPath`"
    `.vscode/c_cpp_properties.json` came from another machine. Delete it and `.vscode/launch.json`, then run `pio project init --ide vscode` and reload VS Code.

## Host tests (gateway)

The irrigation logic, relay order and JSON builders run on a PC with a fake clock and a fake PCF8574. Run from the gateway folder after one `pio run`, so ArduinoJson is in `.pio/libdeps`. Needs `g++` (MinGW or WSL on Windows).

```bash
g++ -std=gnu++17 -Itest/host/stubs -Iinclude \
    -I.pio/libdeps/esp32-s3-devkitm-1/ArduinoJson/src -DSERIAL_DBG_FLAG=1 \
    test/host/test_main.cpp src/irrigation.cpp src/valve_driver.cpp src/utils.cpp \
    -o host_test && ./host_test
```

Expected: `85 passed, 0 failed`.

For the no-pump mode, build `test/host/test_no_pump.cpp` the same way with `-DPUMP_AVAILABLE=0` added. Expected: `5 passed, 0 failed`.

## Bench test over MQTT

Use the middleware account to act as the backend.

Watch everything the gateway sends:

```bash
mosquitto_sub -h mqtt-middlreware.v2.iot.angazaelimu.com -p 1883 \
  -u buni-sf-mddlw-01 -P '<middleware password>' -i bench-listen -q 1 -v \
  -t 'buni/v1/dev_809394/#' -t 'devices/+/telemetry'
```

Send a START, with a new `command_id` every time:

```bash
mosquitto_pub -h mqtt-middlreware.v2.iot.angazaelimu.com -p 1883 \
  -u buni-sf-mddlw-01 -P '<middleware password>' -i bench-send -q 1 \
  -t buni/v1/dev_809394/cmd \
  -m '{"v":1,"command_id":"cmd_bench_01","command":"START","steps":[{"station_id":"stn_01","terminal":"V1","runtime_s":20}],"gap_s":0}'
```

!!! tip "Postman"
    Use `"command_id": "cmd_{{$timestamp}}"` so every send is unique. Keep Retain off.

## What a healthy gateway prints

```
[INIT] -> BUNI SF-KIT Gateway dev_809394 (fw 1.3.0)
[INIT] Pump available (P1 sequenced around every valve change)
[RELAY] PCF8574 found at 0x20, all relays OFF
[GSM] Network connected. CSQ: 18
[GSM] GPRS connected.
[MQTT] Connected. Subscribed to buni/v1/dev_809394/cmd
```

MQTT connect failures print `State:` with a code:

| Code | Meaning |
| --- | --- |
| -4 | Timeout |
| -2 | Network connect failed |
| 4 | Bad username or password |
| 5 | Not authorised (broker ACL) |
