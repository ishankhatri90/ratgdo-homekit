# RATGDO Slim and Mini (ESP8266, 1 MB) firmware: build and bench test

One set of builds for both boards. The Slim v1.00/v2.00 has no buzzer and no IN A/IN B inputs, so on it those features stay idle (D8 is unconnected there; IN A/IN B read idle through the internal pull-ups).

The workflow `.github/workflows/esp07-latest.yml` builds every Monday (or from **Actions → Run workflow**):

| File | Firmware | Flash |
|---|---|---|
| `ratgdo-homekit-X.Y.Z-1mb.bin`, `…-1mb-secplus1.bin` | latest homekit-ratgdo release + `homekit-esp07.patch`, first boot in Sec+2 or Sec+1. Sec+2, Sec+1 and dry contact are chosen on the web page. | USB only. At ~810 KB it leaves no room for a Wi-Fi update on 1 MB. |
| `esphome-ratgdo-1mb-secplusv2.*.bin` | ESPHome, Security+ 2.0 | `factory` over USB, `ota` over Wi-Fi |
| `esphome-ratgdo-1mb-secplusv1.*.bin` | ESPHome, Security+ 1.0 | same |
| `esphome-ratgdo-1mb-drycontact_enc.*.bin` | ESPHome, dry contact + quadrature encoder on IN A/IN B | same |
| `esphome-ratgdo-1mb-drycontact_limits.*.bin` | ESPHome, dry contact + open/close limit switches on IN A/IN B | same |

A run only publishes a new HomeKit release or a newly pinned esphome-ratgdo version (`esphome/slim_pogo_packages/common.yaml`), as a **pre-release**.
A red run means upstream changed something the patch or the configs depend on: read the failed step.
Before relying on a new pre-release, run the checks below.

## Virtual tests (no hardware)

Each run also runs upstream's own tests at the exact versions it builds:

- **ESPHome:** esphome-ratgdo's `tests/` (about 7500 tests at v3570). They compile the real door-control C++ for the PC and drive it through a
  simulated opener: Security+ 2.0 and 1.0 packets, dry-contact pulses and limit switches, encoder counts and
  calibration, commands during a closing delay.
- **HomeKit:** homekit-ratgdo's native PlatformIO tests (`test_core`, `test_integration`, `test_performance`, `test_hardware`).

These cover the protocol and door logic. They do not cover our pins, the buzzer, Wi-Fi or the 1 MB flash, which the
bench checks below catch. For release v3570 of esphome-ratgdo the four ESPHome images also ran in
[digitake/esp8266-emulator](https://github.com/digitake/esp8266-emulator) with a simulated Mini, openers and Home Assistant:
door commands, beep, settings and door position after a power cut, and the Wi-Fi after an update from an older build.

## What the patch changes (HomeKit)

Upstream HomeKit on ESP8266 has no buzzer, and it drives D8 as the "obstructed" status output. On these boards D8
switches the buzzer MOSFET, so upstream firmware would hold the buzzer coil on (about 110 mA DC, no sound)
whenever the beam is blocked. With `-D RATGDO_ESP07` the patch:

- moves the status-obstruction and discrete-close outputs off D8, onto no pin;
- puts the beeper on D8, so the existing upstream features run on this board:
  - **Beep during time-to-close** (web page), which only beeps while a time-to-close delay counts down;
  - the HomeKit Identify beep;
- builds the encoder code (`RATGDO_ENCODER`, an ESP32-only feature upstream). The HomeKit "manually operated" sensor
  is left out because the ESP8266 HomeKit library has no such service.

## Flashing

```sh
pip install esptool
esptool.py --chip esp8266 erase_flash                    # always when switching HomeKit <-> ESPHome
esptool.py --chip esp8266 write_flash 0 <file>.bin       # HomeKit .bin or ESPHome .factory.bin
```

## Bench checks (every build)

Power the D1 Mini from USB-C and open a serial monitor at 115200 baud.

1. **Boot.**
   - HomeKit logs `Flash chip size 0x100000` and `=== Initialization complete`.
   - ESPHome logs `ratgdo` setup with no `[E]` lines.
   - The buzzer stays silent at boot: D8 must be low, or the ESP8266 won't boot either.
2. **Wi-Fi.**
   - HomeKit: join its setup hotspot (its name starts with `ratgdo`).
   - ESPHome: join `ratgdoslim-xxxxxx`, open `192.168.4.1` and enter your Wi-Fi.
   - Then open the device's web page.
3. **Buzzer.**
   - ESPHome:
     1. **Beep test** plays the tune.
     2. Set **Closing Delay** to 5 s and press **Close**: it beeps for 5 s, then the door command goes out.
     3. Turn **Pre-close beep** off: the same close is silent.
     4. **Beeper volume** at 10 % and 100 % changes the loudness.
     5. Wait a minute, unplug the power and plug it in again: both settings are kept. A reboot alone does not show a loss.
   - HomeKit:
     1. Set a time-to-close delay and tick **Beep during time-to-close**, then close from the Home app: it beeps during the delay.
     2. Untick it: the delay is silent.
     3. Identify in the Home app beeps.
4. **Obstruction.**
   - No sensor connected: the device shows obstructed (no sensor pulses).
   - Sensors connected and clear: it shows clear.
   - Block the beam: it shows obstructed and **the buzzer stays silent** (this catches the D8 conflict).
5. **Wi-Fi update (ESPHome only).** Upload the matching `.ota.bin` from the web page or with `esphome upload`; the device must come back up
   on the same Wi-Fi, whatever build it had before (`on_boot` in `common.yaml` finds it). An update from a build before 31 December 2026 still resets the settings once.
   - HomeKit's web update is expected to refuse with "not enough space" on 1 MB.

## Per opener type

**Security+ 2.0** (yellow learn button). Needs a real opener.

1. The log shows sync and a rolling code.
2. Door state follows the wall button and remotes.
3. Open, close, stop and the light work from HA or Home.
4. The **Openings** count rises.
5. Obstruction comes from the opener's packets.

**Security+ 1.0** (purple, red or orange learn button). Needs a real opener.

1. Wall-panel buttons are reflected.
2. Open, close and the light work.
3. Remove and refit the wall panel: control still works with and without it.

**Dry contact + limit switches.** Works on the bench, no opener needed.

1. Meter CTRL to GND: **Toggle door** pulls it low for about 0.5 s.
2. Jumper IN A to GND: Open. Jumper IN B to GND: Closed. Neither: the last moving state.
3. Use reed switches for a real door.
4. HomeKit: choose Dry contact on the web page; IN A and IN B are the open and close limits.

**Dry contact + encoder.**

1. Plug in the encoder and turn it by hand: **Encoder** steps rise one way and fall the other.
2. **Encoder Reverse** flips the direction.
3. On a door: run one full open and one full close to calibrate. Position and the open/closed state then follow the encoder.
4. Stop the door halfway, wait a minute and cut the power: it still shows the same position afterwards.
5. **Encoder Calibration Reset** clears it.
6. HomeKit: choose Dry contact, enable the encoder on the web page and reboot. Watch the encoder position in the status page.
   - This is the least-tested path: upstream only ships the encoder on ESP32.
