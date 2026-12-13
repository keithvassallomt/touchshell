# Changelog

All notable changes to Touchshell are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.7] - 2026-12-13

### Fixed

- **Mouse clicks on the panel's right third and centre went through Touchshell instead of the panel buttons**: the top-right and top-centre swipes covered their part of the panel with an invisible layer that caught every click and replayed it as "toggle this button's menu". Buttons that handle their own clicks were bypassed, so Status Tray's click actions did nothing there and every click opened the icon's menu. Middle and right clicks also opened the menu, and menus opened on release instead of on press. The layer is gone: mouse clicks now reach the panel exactly as they do without Touchshell.
- **Swipes from the panel no longer need that layer**: when a touch lands on a panel button inside a swipe zone, Touchshell now stops the button opening its menu until the touch is over. A swipe opens Quick Settings or the notification list as before, and a tap opens the button's menu when you lift your finger. Panel buttons that don't handle touch themselves no longer get a tap replayed for them. For Status Tray icons this means a touch tap does nothing until Status Tray handles touch itself.

## [1.6] - 2026-12-10

### Changed

- **Choose how to open the text-action bar**: the "Always show the FAB" switch is now an **Open the bar with** choice: **Corner button** (default) or **Three-finger tap**, which hides the button. If you had hidden the FAB, you're moved to Three-finger tap automatically.
- **The Quick Settings "Touch text-action FAB" switch now turns the feature off and on**, like the other switches in that menu. It used to hide the corner button, which also left the three-finger tap active.

### Fixed

- **Three-finger tap opened the text-action bar even with the corner button showing**: the tap was meant to open the bar only when the button was hidden, but it was active whenever the FAB was on. That took three-finger taps, and likely the start of three-finger swipes, away from GNOME and other extensions. It's now only watched for when **Open the bar with** is set to Three-finger tap. Thanks to [@rexendevar](https://github.com/rexendevar) for the report ([#7](https://github.com/keithvassallomt/touchshell/issues/7)).

## [1.5] - 2026-11-20

### Added

- **Left-edge swipe to switch windows**: swipe in from the left edge of the screen to switch to the window you used before this one, and swipe again within two seconds to step through the rest of the open windows on the active workspace. Swipe in and hold to open the Activities overview. Off / Auto / Always, default Auto (tablet mode only), on the Edges page. Thanks to [@PuzzleFoco](https://github.com/PuzzleFoco) ([#6](https://github.com/keithvassallomt/touchshell/pull/6)).

## [1.4] - 2026-11-13

### Fixed

- **Touchshell failed to start on GNOME Shell 51**: enabling the extension threw `TypeError: (intermediate value).get_default_backend is not a function`, because GNOME Shell 51 removed `Clutter.get_default_backend()`. The tablet-mode monitor now gets the input seat from the stage's context instead. Thanks to [@Blaqwood](https://github.com/Blaqwood) for the report ([#4](https://github.com/keithvassallomt/touchshell/issues/4)).
- **Touch text-action FAB failed to enable on GNOME Shell 51**: turning the FAB on threw `No property vertical on Gjs_lib_textActionFab_ActionBar`, because GNOME Shell 51 removed the `vertical` property of `St.BoxLayout`. The FAB's bars now set `orientation` instead, which GNOME Shell has supported since 48.

## [1.3] — 2026-09-17

### Changed

- **GNOME Shell 51 support** — Touchshell now declares compatibility with GNOME Shell 51.

## [1.2] — 2026-06-22

### Added

- **Flick to tile** — while dragging a window by touch, a quick flick snaps it: flick left or right to tile it to that half of the screen, flick up to maximize, flick down to minimize. A slow drag-and-drop leaves the window where it lands, and mouse drags are unaffected. Off / Auto / Always, default Always, on the Windows page. Thanks to [@ayifahmi](https://github.com/ayifahmi) ([#2](https://github.com/keithvassallomt/touchshell/pull/2)).

## [1.1] — 2026-06-20

### Fixed

- **Preferences freeze on machines without hardware video decode** — opening preferences built every page up front and started all bundled demo videos playing at once, so all ~13 streams decoded simultaneously and could pin the CPU and freeze the prefs window (reproducible on hardware with no VAAPI/v4l2 decoder, such as the Surface Pro 11). Demo playback is now gated on each card's `map`/`unmap`, so only the visible tab's demos decode. Thanks to [@ayifahmi](https://github.com/ayifahmi) ([#1](https://github.com/keithvassallomt/touchshell/pull/1)).

## [1.0] — 2026-05-14

Initial public release. Supports GNOME Shell 49 and 50 on Wayland.

### Edges

- **Bottom edge → Overview** — swipe up from the bottom edge to open the Activities overview, with 1:1 finger-tracked animation.
- **Top-right → Quick Settings** — swipe down from the top-right corner to open Quick Settings, including over fullscreen apps.
- **Top-center → Notifications** — swipe down from the top-center to open the date menu (notifications and calendar).

### Workspaces

- **Desktop horizontal swipe** — single-finger horizontal swipe on the desktop switches workspaces with 1:1 tracking; RTL-aware.
- **In-overview horizontal swipe** — single-finger horizontal swipe over the overview switches workspaces.
- **Bottom action bar** — a thin strip pinned to the bottom of the primary monitor for workspace-switching over fullscreen apps, with a per-app hide list.

### Overview

- **Desktop swipe up → Overview** — single-finger upward swipe on the desktop opens the overview.
- **In-overview vertical swipe** — swipe up to reveal the app grid; swipe down to return to the windows view (or to the desktop).
- **Flick to close** — flick a window thumbnail upward in the overview to close that window.

### Windows

- **Fullscreen Apps mode** — open new windows maximized by default, with a two-finger downward swipe escape hatch and a per-app exclusion list.
- **Top panel auto-hide** — hides the top panel when a window is maximized; reveals on top-edge proximity and during panel menu interactions.

### Touch helpers

- **Swipe to dismiss notifications** — swipe up on a banner or left on a list item in the date menu to dismiss.
- **Touch text-action FAB** — floating action button that expands into a Cut / Copy / Paste / Select All / Keyboard bar, working in any app that responds to the standard shortcuts. Draggable and position-persisted, with an optional three-finger-tap summon mode.

### Activation modes

- Every feature has a three-way activation toggle: **Off**, **Auto** (active only in tablet mode), or **Always** (active regardless of mode), with sensible per-feature defaults.

[1.3]: https://github.com/keithvassallomt/touchshell/releases/tag/v1.3
[1.2]: https://github.com/keithvassallomt/touchshell/releases/tag/v1.2
[1.1]: https://github.com/keithvassallomt/touchshell/releases/tag/v1.1
[1.0]: https://github.com/keithvassallomt/touchshell/releases/tag/v1.0
