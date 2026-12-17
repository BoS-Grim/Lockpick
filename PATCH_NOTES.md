# Patch notes

Newest first. To update, copy the two files in [`sdcard/`](sdcard) over the
old ones on the Pip-Boy's SD card. Your saved best is kept.

## 1.0.3 (16 December 2026)

- Fix: a thin bar with two gaps could appear at the very bottom of the screen
  during a game. It was the lowest rows of the Pip-Boy's own status bar, which
  the Pip-Boy redraws whenever USB power is connected or removed, even while
  an app is running. The game now keeps it hidden while it runs.

## 1.0.2 (16 December 2026)

- `EXIT` no longer leaves the screen black for about half a second while the
  Pip-Boy rebuilds its apps list: `RETURNING TO APPS` stays up until the list
  is drawn.
- `EXIT` now lands on INV > APPS. Before, the Pip-Boy opened the first INV
  page a moment after the list was drawn.

## 1.0.1 (16 December 2026)

- Pressing the top-left knob during a lock now asks first, `KEEP PLAYING` or
  `GIVE UP`, where it used to end the run at once. `KEEP PLAYING` is lit to
  begin with; turn either knob to move between the two and press to choose.
- The bobby pin now sits in the round part of the keyhole and stays there as
  the lock turns. Before, it stayed at the middle of the lock, so it looked
  off centre once the lock was turned.

## 1.0.0 (16 December 2026)

- First release: four levels of lock (Novice, Advanced, Expert, Master), 5
  bobby pins to start, a pin back for each Expert or Master lock, and a saved
  best run.
