
    const schema = {
  "asyncapi": "3.1.0",
  "info": {
    "title": "Buni SF-Kit Gateway MQTT API",
    "version": "1.3.0",
    "description": "MQTT interface of the Buni SF-Kit gateway (firmware 1.3.0).\n\nThe gateway relays sensor readings from LoRa nodes to the cloud, and runs\nirrigation commands from the backend on its valve and pump relays.\n\nThis document is written from the gateway's side: send means the gateway\npublishes, receive means the gateway subscribes.\n\nGeneral rules:\n- No message from the gateway carries a timestamp. The gateway has no wall\n  clock, so the backend stamps every message on receipt.\n- Missing sensor values are left out of telemetry. They are never sent as\n  null or 0.\n- Commands must be published with Retain off. Every command_id must be new:\n  a repeated id only gets its original ACK back, and nothing runs.\n- The gateway ignores unknown fields in commands, and does not check\n  issued_at. The backend must not send stale commands, and must not\n  retry a START after an ACK timeout.\n\nFirmware internals (pins, LoRa packet, pump interlock, build steps) are\ndocumented in the firmware docs.\n",
    "contact": {
      "name": "Keith Brian"
    }
  },
  "defaultContentType": "application/json",
  "servers": {
    "production": {
      "host": "mqtt-middlreware.v2.iot.angazaelimu.com:1883",
      "protocol": "mqtt",
      "protocolVersion": "3.1.1",
      "description": "Plain MQTT over TCP, no TLS. The gateway connects over SIM800 GPRS with\nclient id = username = its device id (dev_809394).\n",
      "security": [
        {
          "type": "userPassword",
          "description": "MQTT username and password. The gateway uses its device id as the username."
        }
      ],
      "bindings": {
        "mqtt": {
          "clientId": "dev_809394",
          "cleanSession": true,
          "keepAlive": 60,
          "lastWill": {
            "topic": "buni/v1/dev_809394/status",
            "qos": 1,
            "message": "{\"v\":1,\"device_id\":\"dev_809394\",\"online\":false}",
            "retain": true
          },
          "bindingVersion": "0.2.0"
        }
      }
    }
  },
  "channels": {
    "telemetry": {
      "address": "devices/{nodeId}/telemetry",
      "title": "Node telemetry",
      "description": "One message per sensor node reading. Each node is its own device on the platform.",
      "parameters": {
        "nodeId": {
          "description": "The node's numeric device id on the cloud platform (NODE_CLOUD_ID in the node firmware).",
          "examples": [
            "115057"
          ]
        }
      },
      "messages": {
        "telemetry": {
          "name": "telemetry",
          "title": "Node reading",
          "summary": "Sensor values from one node, relayed by the gateway.",
          "payload": {
            "type": "object",
            "description": "Sensor keys are present only when the node read that sensor\nsuccessfully. Fields always appear in the order listed here.\n",
            "required": [
              "v",
              "device_id",
              "user_defined_id",
              "source",
              "project_id",
              "user_id",
              "boot",
              "seq",
              "rssi"
            ],
            "properties": {
              "v": {
                "type": "integer",
                "enum": [
                  1
                ],
                "description": "Payload format version.",
                "x-parser-schema-id": "Version"
              },
              "device_id": {
                "type": "string",
                "pattern": "^[0-9]+$",
                "description": "The node's platform id, as a string. Same value as nodeId in the topic.",
                "examples": [
                  "115057"
                ],
                "x-parser-schema-id": "<anonymous-schema-2>"
              },
              "user_defined_id": {
                "type": "string",
                "maxLength": 15,
                "pattern": "^[A-Za-z0-9._-]*$",
                "description": "The node's label. Characters outside this set are replaced with underscores.",
                "examples": [
                  "SCTN-B1-MD"
                ],
                "x-parser-schema-id": "<anonymous-schema-3>"
              },
              "source": {
                "type": "string",
                "pattern": "^[0-9]+$",
                "description": "Same as device_id.",
                "x-parser-schema-id": "<anonymous-schema-4>"
              },
              "project_id": {
                "type": "integer",
                "examples": [
                  478471
                ],
                "x-parser-schema-id": "<anonymous-schema-5>"
              },
              "user_id": {
                "type": "integer",
                "examples": [
                  433385
                ],
                "x-parser-schema-id": "<anonymous-schema-6>"
              },
              "boot": {
                "type": "integer",
                "minimum": 1,
                "description": "Gateway reset counter, stored in flash. With seq, lets the backend drop duplicates.",
                "x-parser-schema-id": "<anonymous-schema-7>"
              },
              "seq": {
                "type": "integer",
                "minimum": 0,
                "maximum": 65535,
                "description": "Reading counter since the gateway booted. Wraps to 0 after 65535.",
                "x-parser-schema-id": "<anonymous-schema-8>"
              },
              "rssi": {
                "type": "integer",
                "description": "LoRa signal strength of this node's packet at the gateway, in dBm.",
                "examples": [
                  -72
                ],
                "x-parser-schema-id": "<anonymous-schema-9>"
              },
              "battery_voltage": {
                "type": "number",
                "description": "Volts, 2 decimal places.",
                "x-parser-schema-id": "<anonymous-schema-10>"
              },
              "battery_charge_level": {
                "type": "integer",
                "minimum": 0,
                "maximum": 100,
                "x-parser-schema-id": "Percent"
              },
              "battery_charging_state": {
                "type": "string",
                "enum": [
                  "charging",
                  "discharging",
                  "full"
                ],
                "description": "Worked out from the solar and battery voltages.",
                "x-parser-schema-id": "<anonymous-schema-11>"
              },
              "solar_voltage": {
                "type": "number",
                "description": "Volts, 2 decimal places.",
                "x-parser-schema-id": "<anonymous-schema-12>"
              },
              "solar_charge_level": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.battery_charge_level",
              "temperature": {
                "type": "number",
                "description": "Air temperature, °C (AHT10).",
                "x-parser-schema-id": "<anonymous-schema-13>"
              },
              "humidity": {
                "type": "number",
                "description": "Relative humidity, % (AHT10).",
                "x-parser-schema-id": "<anonymous-schema-14>"
              },
              "soil_moisture": {
                "type": "number",
                "description": "Soil moisture, %.",
                "x-parser-schema-id": "<anonymous-schema-15>"
              },
              "soil_temperature": {
                "type": "number",
                "description": "Soil temperature, °C.",
                "x-parser-schema-id": "<anonymous-schema-16>"
              },
              "soil_ph": {
                "type": "number",
                "description": "Soil pH.",
                "x-parser-schema-id": "<anonymous-schema-17>"
              },
              "ambient_light": {
                "type": "number",
                "description": "Light level as a percentage of the sensor's range (TEMT6000). Not lux.",
                "x-parser-schema-id": "<anonymous-schema-18>"
              },
              "npk_n": {
                "type": "integer",
                "minimum": 0,
                "maximum": 65534,
                "description": "Nitrogen, mg/kg.",
                "x-parser-schema-id": "<anonymous-schema-19>"
              },
              "npk_p": {
                "type": "integer",
                "minimum": 0,
                "maximum": 65534,
                "description": "Phosphorus, mg/kg.",
                "x-parser-schema-id": "<anonymous-schema-20>"
              },
              "npk_k": {
                "type": "integer",
                "minimum": 0,
                "maximum": 65534,
                "description": "Potassium, mg/kg.",
                "x-parser-schema-id": "<anonymous-schema-21>"
              },
              "tds": {
                "type": "integer",
                "minimum": 0,
                "maximum": 65534,
                "description": "Total dissolved solids, ppm (soil EC × 0.5).",
                "x-parser-schema-id": "<anonymous-schema-22>"
              }
            },
            "x-parser-schema-id": "Telemetry"
          },
          "examples": [
            {
              "name": "allSensors",
              "summary": "Every sensor read successfully",
              "payload": {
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
            },
            {
              "name": "soilProbeAndAht10Failed",
              "summary": "Soil probe and AHT10 failed, so their keys are left out",
              "payload": {
                "v": 1,
                "device_id": "115057",
                "user_defined_id": "SCTN-B1-MD",
                "source": "115057",
                "project_id": 478471,
                "user_id": 433385,
                "boot": 14,
                "seq": 1043,
                "rssi": -91,
                "battery_voltage": 3.62,
                "battery_charge_level": 52,
                "battery_charging_state": "discharging",
                "solar_voltage": 0.31,
                "solar_charge_level": 6,
                "ambient_light": 2
              }
            }
          ],
          "x-parser-unique-object-id": "telemetry"
        }
      },
      "x-parser-unique-object-id": "telemetry"
    },
    "command": {
      "address": "buni/v1/{deviceId}/cmd",
      "title": "Irrigation commands",
      "description": "START and STOP commands from the backend. Publish with Retain off.",
      "parameters": {
        "deviceId": {
          "description": "The gateway's device id (GWAY_DEVICE_ID in the gateway firmware).",
          "examples": [
            "dev_809394"
          ]
        }
      },
      "messages": {
        "start": {
          "name": "start",
          "title": "START",
          "summary": "Run up to 8 valve steps in order.",
          "correlationId": {
            "description": "The ACK carries the same command_id as the command it answers.",
            "location": "$message.payload#/command_id"
          },
          "payload": {
            "type": "object",
            "required": [
              "v",
              "command_id",
              "command",
              "steps"
            ],
            "description": "Validation order: version and command, then steps (count, gap, each\nstep's station_id, terminal and runtime_s), then the total. Runtimes plus\ngaps must not exceed 14400 s (4 h), otherwise SEQUENCE_TOO_LONG.\n",
            "properties": {
              "v": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.v",
              "command_id": {
                "type": "string",
                "minLength": 1,
                "maxLength": 63,
                "description": "Unique per command. The gateway remembers the last 8 and answers a repeat with its original ACK only.",
                "x-parser-schema-id": "CommandId"
              },
              "command": {
                "type": "string",
                "enum": [
                  "START"
                ],
                "x-parser-schema-id": "<anonymous-schema-24>"
              },
              "steps": {
                "type": "array",
                "minItems": 1,
                "maxItems": 8,
                "description": "Empty gives BAD_PAYLOAD. More than 8 gives SEQUENCE_TOO_LONG.",
                "items": {
                  "type": "object",
                  "required": [
                    "station_id",
                    "terminal",
                    "runtime_s"
                  ],
                  "properties": {
                    "station_id": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 23,
                      "description": "Backend station id, echoed in state messages. Missing, empty or too long gives BAD_PAYLOAD.",
                      "x-parser-schema-id": "<anonymous-schema-26>"
                    },
                    "terminal": {
                      "type": "string",
                      "enum": [
                        "V1",
                        "V2",
                        "V3",
                        "V4"
                      ],
                      "description": "Valve relay. The pump (P1) is controlled by the firmware only and is\nrejected here with UNKNOWN_TERMINAL.\n",
                      "x-parser-schema-id": "Terminal"
                    },
                    "runtime_s": {
                      "type": "integer",
                      "minimum": 1,
                      "maximum": 3600,
                      "description": "Seconds this valve stays open. Must be a whole number, otherwise\nINVALID_RUNTIME. With a pump, the pump start and stop waits (about\n1 s each) count inside this time.\n",
                      "x-parser-schema-id": "<anonymous-schema-27>"
                    }
                  },
                  "x-parser-schema-id": "Step"
                },
                "x-parser-schema-id": "<anonymous-schema-25>"
              },
              "gap_s": {
                "type": "integer",
                "minimum": 0,
                "maximum": 300,
                "default": 0,
                "description": "Seconds with every relay off between steps. 0 switches straight to the next valve.",
                "x-parser-schema-id": "<anonymous-schema-28>"
              },
              "issued_at": {
                "type": "string",
                "format": "date-time",
                "description": "Accepted but not checked by the gateway.",
                "x-parser-schema-id": "<anonymous-schema-29>"
              }
            },
            "x-parser-schema-id": "StartCommand"
          },
          "examples": [
            {
              "name": "twoValves",
              "summary": "V1 then V2, 10 s each, no gap",
              "payload": {
                "v": 1,
                "command_id": "cmd_single_relay_01",
                "command": "START",
                "steps": [
                  {
                    "station_id": "stn_01",
                    "terminal": "V1",
                    "runtime_s": 10
                  },
                  {
                    "station_id": "stn_02",
                    "terminal": "V2",
                    "runtime_s": 10
                  }
                ],
                "gap_s": 0,
                "issued_at": "2026-10-12T10:00:00Z"
              }
            }
          ],
          "x-parser-unique-object-id": "start"
        },
        "stop": {
          "name": "stop",
          "title": "STOP",
          "summary": "Stop any running sequence. Accepted while idle too.",
          "correlationId": "$ref:$.channels.command.messages.start.correlationId",
          "payload": {
            "type": "object",
            "required": [
              "v",
              "command_id",
              "command"
            ],
            "properties": {
              "v": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.v",
              "command_id": "$ref:$.channels.command.messages.start.payload.properties.command_id",
              "command": {
                "type": "string",
                "enum": [
                  "STOP"
                ],
                "x-parser-schema-id": "<anonymous-schema-30>"
              },
              "reason": {
                "type": "string",
                "description": "Accepted and ignored. The state still reports stop_command.",
                "examples": [
                  "user_stop"
                ],
                "x-parser-schema-id": "<anonymous-schema-31>"
              },
              "issued_at": {
                "type": "string",
                "format": "date-time",
                "description": "Accepted but not checked by the gateway.",
                "x-parser-schema-id": "<anonymous-schema-32>"
              }
            },
            "x-parser-schema-id": "StopCommand"
          },
          "examples": [
            {
              "name": "userStop",
              "payload": {
                "v": 1,
                "command_id": "cmd_fpk77f",
                "command": "STOP",
                "reason": "user_stop",
                "issued_at": "2026-10-19T16:51:48.007+03:00"
              }
            }
          ],
          "x-parser-unique-object-id": "stop"
        }
      },
      "x-parser-unique-object-id": "command"
    },
    "ack": {
      "address": "buni/v1/{deviceId}/ack",
      "title": "Command acknowledgements",
      "description": "One ACK per command, matched by command_id. Broken JSON or a missing command_id gets no ACK.",
      "parameters": {
        "deviceId": "$ref:$.channels.command.parameters.deviceId"
      },
      "messages": {
        "ack": {
          "name": "ack",
          "title": "ACK",
          "summary": "Accepted or rejected, for every command that has a command_id.",
          "correlationId": "$ref:$.channels.command.messages.start.correlationId",
          "payload": {
            "type": "object",
            "required": [
              "v",
              "device_id",
              "command_id",
              "status"
            ],
            "properties": {
              "v": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.v",
              "device_id": {
                "type": "string",
                "examples": [
                  "dev_809394"
                ],
                "x-parser-schema-id": "<anonymous-schema-34>"
              },
              "command_id": "$ref:$.channels.command.messages.start.payload.properties.command_id",
              "status": {
                "type": "string",
                "enum": [
                  "accepted",
                  "rejected"
                ],
                "x-parser-schema-id": "<anonymous-schema-35>"
              },
              "error": {
                "type": "string",
                "description": "Present only when status is rejected.",
                "enum": [
                  "BAD_PAYLOAD",
                  "UNKNOWN_TERMINAL",
                  "INVALID_RUNTIME",
                  "SEQUENCE_TOO_LONG",
                  "HARDWARE_FAULT"
                ],
                "x-parser-schema-id": "<anonymous-schema-36>"
              }
            },
            "x-parser-schema-id": "Ack"
          },
          "examples": [
            {
              "name": "accepted",
              "payload": {
                "v": 1,
                "device_id": "dev_809394",
                "command_id": "cmd_single_relay_01",
                "status": "accepted"
              }
            },
            {
              "name": "rejected",
              "payload": {
                "v": 1,
                "device_id": "dev_809394",
                "command_id": "cmd_x",
                "status": "rejected",
                "error": "UNKNOWN_TERMINAL"
              }
            }
          ],
          "x-parser-unique-object-id": "ack"
        }
      },
      "x-parser-unique-object-id": "ack"
    },
    "state": {
      "address": "buni/v1/{deviceId}/state",
      "title": "Irrigation state",
      "description": "Published retained on every change, every 30 s while running, and once on every connect.",
      "parameters": {
        "deviceId": "$ref:$.channels.command.parameters.deviceId"
      },
      "messages": {
        "state": {
          "name": "state",
          "title": "Irrigation state",
          "payload": {
            "type": "object",
            "required": [
              "v",
              "device_id",
              "state",
              "outputs"
            ],
            "properties": {
              "v": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.v",
              "device_id": {
                "type": "string",
                "examples": [
                  "dev_809394"
                ],
                "x-parser-schema-id": "<anonymous-schema-38>"
              },
              "state": {
                "type": "string",
                "enum": [
                  "idle",
                  "running",
                  "transitioning",
                  "fault"
                ],
                "description": "transitioning is a gap between steps. fault means the relay expander stopped answering.",
                "x-parser-schema-id": "<anonymous-schema-39>"
              },
              "station_id": {
                "type": "string",
                "description": "Present while running.",
                "x-parser-schema-id": "<anonymous-schema-40>"
              },
              "terminal": "$ref:$.channels.command.messages.start.payload.properties.steps.items.properties.terminal",
              "remaining_s": {
                "type": "integer",
                "minimum": 0,
                "description": "Seconds left in the current step, or in the gap while transitioning.",
                "x-parser-schema-id": "<anonymous-schema-41>"
              },
              "step": {
                "type": "integer",
                "minimum": 1,
                "description": "Current step, 1-based. While transitioning, the upcoming step.",
                "x-parser-schema-id": "<anonymous-schema-42>"
              },
              "steps_total": {
                "type": "integer",
                "minimum": 1,
                "maximum": 8,
                "x-parser-schema-id": "<anonymous-schema-43>"
              },
              "sequence_remaining_s": {
                "type": "integer",
                "minimum": 0,
                "description": "Seconds until the whole sequence ends, gaps included.",
                "x-parser-schema-id": "<anonymous-schema-44>"
              },
              "last_command_id": {
                "type": "string",
                "description": "The last accepted command. Absent after a reboot until a command arrives.",
                "x-parser-schema-id": "<anonymous-schema-45>"
              },
              "last_stop_reason": {
                "type": "string",
                "enum": [
                  "timer_expired",
                  "stop_command",
                  "fault",
                  "reboot"
                ],
                "description": "Present when idle or in fault.",
                "x-parser-schema-id": "<anonymous-schema-46>"
              },
              "outputs": {
                "type": "object",
                "description": "Relay outputs, 1 = on. P1 is the pump, always 0 when the gateway has no pump.",
                "required": [
                  "V1",
                  "V2",
                  "V3",
                  "V4",
                  "P1"
                ],
                "properties": {
                  "V1": {
                    "type": "integer",
                    "enum": [
                      0,
                      1
                    ],
                    "x-parser-schema-id": "<anonymous-schema-47>"
                  },
                  "V2": {
                    "type": "integer",
                    "enum": [
                      0,
                      1
                    ],
                    "x-parser-schema-id": "<anonymous-schema-48>"
                  },
                  "V3": {
                    "type": "integer",
                    "enum": [
                      0,
                      1
                    ],
                    "x-parser-schema-id": "<anonymous-schema-49>"
                  },
                  "V4": {
                    "type": "integer",
                    "enum": [
                      0,
                      1
                    ],
                    "x-parser-schema-id": "<anonymous-schema-50>"
                  },
                  "P1": {
                    "type": "integer",
                    "enum": [
                      0,
                      1
                    ],
                    "x-parser-schema-id": "<anonymous-schema-51>"
                  }
                },
                "x-parser-schema-id": "Outputs"
              }
            },
            "x-parser-schema-id": "State"
          },
          "examples": [
            {
              "name": "running",
              "payload": {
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
                "outputs": {
                  "V1": 1,
                  "V2": 0,
                  "V3": 0,
                  "V4": 0,
                  "P1": 1
                }
              }
            },
            {
              "name": "idleAfterRun",
              "payload": {
                "v": 1,
                "device_id": "dev_809394",
                "state": "idle",
                "last_command_id": "cmd_single_relay_01",
                "last_stop_reason": "timer_expired",
                "outputs": {
                  "V1": 0,
                  "V2": 0,
                  "V3": 0,
                  "V4": 0,
                  "P1": 0
                }
              }
            }
          ],
          "x-parser-unique-object-id": "state"
        }
      },
      "x-parser-unique-object-id": "state"
    },
    "status": {
      "address": "buni/v1/{deviceId}/status",
      "title": "Gateway online status",
      "description": "Published retained as online on connect. The broker publishes the Last Will (online false) if the gateway drops without a clean disconnect.",
      "parameters": {
        "deviceId": "$ref:$.channels.command.parameters.deviceId"
      },
      "messages": {
        "status": {
          "name": "status",
          "title": "Online status",
          "payload": {
            "type": "object",
            "required": [
              "v",
              "device_id",
              "online"
            ],
            "properties": {
              "v": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.v",
              "device_id": {
                "type": "string",
                "examples": [
                  "dev_809394"
                ],
                "x-parser-schema-id": "<anonymous-schema-53>"
              },
              "online": {
                "type": "boolean",
                "x-parser-schema-id": "<anonymous-schema-54>"
              },
              "firmware_version": {
                "type": "string",
                "description": "Present when online is true.",
                "examples": [
                  "1.3.0"
                ],
                "x-parser-schema-id": "<anonymous-schema-55>"
              }
            },
            "x-parser-schema-id": "Status"
          },
          "examples": [
            {
              "name": "online",
              "payload": {
                "v": 1,
                "device_id": "dev_809394",
                "online": true,
                "firmware_version": "1.3.0"
              }
            },
            {
              "name": "lastWill",
              "summary": "Published by the broker when the gateway drops off",
              "payload": {
                "v": 1,
                "device_id": "dev_809394",
                "online": false
              }
            }
          ],
          "x-parser-unique-object-id": "status"
        }
      },
      "x-parser-unique-object-id": "status"
    }
  },
  "operations": {
    "sendTelemetry": {
      "action": "send",
      "channel": "$ref:$.channels.telemetry",
      "summary": "Upload one node reading.",
      "description": "Readings received while offline are buffered (up to 20) and sent after reconnecting. The oldest is dropped when the buffer is full.",
      "bindings": {
        "mqtt": {
          "qos": 0,
          "retain": false,
          "bindingVersion": "0.2.0"
        }
      },
      "messages": [
        "$ref:$.channels.telemetry.messages.telemetry"
      ],
      "x-parser-unique-object-id": "sendTelemetry"
    },
    "receiveCommand": {
      "action": "receive",
      "channel": "$ref:$.channels.command",
      "summary": "Receive a START or STOP from the backend.",
      "description": "The whole command is validated before any relay moves. The first failed\ncheck decides the ACK error. A START received while another is running\nreplaces it.\n",
      "bindings": {
        "mqtt": {
          "qos": 1,
          "bindingVersion": "0.2.0"
        }
      },
      "messages": [
        "$ref:$.channels.command.messages.start",
        "$ref:$.channels.command.messages.stop"
      ],
      "reply": {
        "channel": "$ref:$.channels.ack",
        "messages": [
          "$ref:$.channels.ack.messages.ack"
        ]
      },
      "x-parser-unique-object-id": "receiveCommand"
    },
    "sendState": {
      "action": "send",
      "channel": "$ref:$.channels.state",
      "summary": "Report the irrigation state and relay outputs.",
      "bindings": {
        "mqtt": {
          "qos": 0,
          "retain": true,
          "bindingVersion": "0.2.0"
        }
      },
      "messages": [
        "$ref:$.channels.state.messages.state"
      ],
      "x-parser-unique-object-id": "sendState"
    },
    "sendStatus": {
      "action": "send",
      "channel": "$ref:$.channels.status",
      "summary": "Announce that the gateway is online.",
      "bindings": {
        "mqtt": {
          "qos": 0,
          "retain": true,
          "bindingVersion": "0.2.0"
        }
      },
      "messages": [
        "$ref:$.channels.status.messages.status"
      ],
      "x-parser-unique-object-id": "sendStatus"
    }
  },
  "components": {
    "securitySchemes": {
      "userPassword": "$ref:$.servers.production.security[0]"
    },
    "parameters": {
      "nodeId": "$ref:$.channels.telemetry.parameters.nodeId",
      "deviceId": "$ref:$.channels.command.parameters.deviceId"
    },
    "messages": {
      "telemetry": "$ref:$.channels.telemetry.messages.telemetry",
      "startCommand": "$ref:$.channels.command.messages.start",
      "stopCommand": "$ref:$.channels.command.messages.stop",
      "ack": "$ref:$.channels.ack.messages.ack",
      "state": "$ref:$.channels.state.messages.state",
      "status": "$ref:$.channels.status.messages.status"
    },
    "correlationIds": {
      "commandId": "$ref:$.channels.command.messages.start.correlationId"
    },
    "schemas": {
      "Version": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.v",
      "CommandId": "$ref:$.channels.command.messages.start.payload.properties.command_id",
      "Terminal": "$ref:$.channels.command.messages.start.payload.properties.steps.items.properties.terminal",
      "Step": "$ref:$.channels.command.messages.start.payload.properties.steps.items",
      "StartCommand": "$ref:$.channels.command.messages.start.payload",
      "StopCommand": "$ref:$.channels.command.messages.stop.payload",
      "Ack": "$ref:$.channels.ack.messages.ack.payload",
      "Outputs": "$ref:$.channels.state.messages.state.payload.properties.outputs",
      "State": "$ref:$.channels.state.messages.state.payload",
      "Status": "$ref:$.channels.status.messages.status.payload",
      "Percent": "$ref:$.channels.telemetry.messages.telemetry.payload.properties.battery_charge_level",
      "Telemetry": "$ref:$.channels.telemetry.messages.telemetry.payload"
    }
  },
  "x-parser-spec-parsed": true,
  "x-parser-api-version": 3,
  "x-parser-spec-stringified": true
};
    const config = {"show":{"sidebar":true},"sidebar":{"showOperations":"byOperationsTags"}};
    const appRoot = document.getElementById('root');
    AsyncApiStandalone.render(
        { schema, config, }, appRoot
    );
  