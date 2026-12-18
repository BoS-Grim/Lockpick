# Lockpick

A bobby-pin lockpicking game for the Pip-Boy 3000 Mk V (The Wand Company).
Find the sweet spot with the pin, turn the lock, and see how many locks you
can open before your last pin snaps.

> **Mk V only.** It runs from INV > APPS on the Pip-Boy 3000 Mk V. It is a
> different program from the Lockpick holotape by Radiomaru7, which is for the
> Pip-Boy 3000.

![Lockpick on the Pip-Boy: title screen and a lock nearly open](screenshot.png)

## How to play

1. Move the bobby pin around the top half of the lock.
2. Turn the lock. On the sweet spot it turns all the way and opens. Away from
   it the lock stops early: the further the pin is from the sweet spot, the
   less the lock turns.
3. Keep turning a lock that has stopped and the pin takes the strain. Strain
   it too often and it snaps. The boxes under `PINS` show how much strain the
   pin has left.
4. Moving the pin lets the lock spring back, so you can try another spot.

You start with 5 bobby pins. The run ends when the last one snaps, and your
best run is saved.

Every three locks the difficulty goes up:

| Locks picked | Level    | Sweet spot           | Pin snaps on   | Opening it gives |
| ------------ | -------- | -------------------- | -------------- | ---------------- |
| 0 to 2       | NOVICE   | 15 degrees each side | the 4th strain |                  |
| 3 to 5       | ADVANCED | 10 degrees each side | the 3rd strain |                  |
| 6 to 8       | EXPERT   | 6 degrees each side  | the 3rd strain | 1 bobby pin      |
| 9 and up     | MASTER   | 3 degrees each side  | the 2nd strain | 1 bobby pin      |

## Controls

The title screen names the wheels the same way: `TOP WHEEL: PIN  LEFT WHEEL:
TURN`.

| Input                   | Action                                       |
| ----------------------- | -------------------------------------------- |
| Top-right knob (rotate) | Move the bobby pin (title: choose menu item) |
| Top-left knob (up)      | Turn the lock                                |
| Top-left knob (down)    | Ease the lock back                           |
| Top-left knob (press)   | Title: select. In a lock: ask to give up     |
| Top-right torch button  | Cycle screen brightness                      |
| Title menu `EXIT`       | Return to INV > APPS                         |
| Power button            | Sleep (the game closes itself)               |

Pressing the top-left knob during a lock asks first: `KEEP PLAYING` (lit to
begin with) or `GIVE UP`. Turn either knob to move between the two and press
the top-left knob to choose. `GIVE UP` ends the run and goes back to the
title.

## Install

Copy the two files in [`sdcard/`](sdcard) to the same places on the Pip-Boy's
SD card:

| File in this repository        | Goes to on the SD card  |
| ------------------------------ | ----------------------- |
| `sdcard/USER/lockpick.js`      | `USER/lockpick.js`      |
| `sdcard/APPINFO/lockpick.info` | `APPINFO/lockpick.info` |

You can do that with the card in a card reader, or over USB with the file
manager on [pip-boy.com](https://www.pip-boy.com/3000-mk-v/file-manager). The
game then appears as **Lockpick** under INV > APPS.

The game makes one file of its own, `USER/LOCKPICK/BEST.TXT`, which holds your
best run. Delete it to reset the best. Nothing else on the Pip-Boy is changed,
and nothing is written to its internal flash.

## Memory and other apps

Lockpick needs only about 550 blocks of memory while it runs, so it starts
even with other apps loaded. Apps that keep running in the background after
you exit them, for example the light effects of HAMCo LED (about 1,300
blocks) or the hum of CRT Theme Editor (about 800), keep their memory until
the Pip-Boy is switched fully off, and when free memory runs very low the
Pip-Boy's own menus can stop working (the top and bottom bars go missing and
turning the dial does nothing). If that happens, switch the Pip-Boy fully off
(the power-off animation plays) and on again; sleep keeps everything in
memory, so it does not help.

## Tested

On a Pip-Boy 3000 Mk V with firmware 2.04 (Espruino 2v29.402):

- The file on the device was checked against the one in this repository.
- Opened from INV > APPS with 26 apps installed: about 4,000 memory blocks
  were free at the list and about 3,450 while playing, with no errors.
- A lock was turned and opened (1.0.0). In 1.0.1 the give-up question was
  opened twice: `KEEP PLAYING` went back to the same lock, `GIVE UP` went to
  the title, and `EXIT` went back to the apps list. Memory came back and the
  saved best was untouched.
- The lock was turned to its last step with the pin straight up and at an
  angle: the pin's inner end sat in the round part of the keyhole each time.
- 1.0.2: `EXIT` from the title put up `RETURNING TO APPS`, then the Pip-Boy
  was on INV > APPS with the list drawn, no errors, memory back and the saved
  best untouched.
- 1.0.3: while the game ran, the Pip-Boy's status bar switch was set, and
  it was cleared again after `EXIT`. Three launches and exits in a row left
  the apps list with the same free memory.
- The wheel turns in these tests were sent to the Pip-Boy over USB, not made
  by hand.

In a simulator: every level, the pin bonus, strain and snapping, the give-up
question, game over, saving the best, exit, and closing by sleep, the power button or the mode dial
at seven different moments. Each time no timers or wheel listeners were left
behind. It also took 60,000 random inputs without an error.

Not tested: firmware other than 2.04.

## Patch notes

Current version: **1.0.3**. The Pip-Boy's status bar no longer shows through at
the bottom of the screen when USB power comes or goes. Since 1.0.2 `EXIT` shows `RETURNING TO APPS` in place of a
black screen and lands on the apps list. Since 1.0.1 pressing the knob during
a lock asks before giving up the run, and the bobby pin stays in the keyhole
as the lock turns.
Every version's changes are in
[PATCH_NOTES.md](PATCH_NOTES.md).

## Source

[`source/`](source) holds the TypeScript source in the layout of the community
repository,
[CodyTolene/pip-boy-3000-mk-v-apps](https://github.com/CodyTolene/pip-boy-3000-mk-v-apps).
`sdcard/USER/lockpick.js` is the file that repository's build makes from it
(5,486 bytes).

The game uses only the Pip-Boy's built-in sounds and fonts. It has no sound or
picture files of its own.

## License

MIT. See [LICENSE](LICENSE).

Written with Claude's help. Not affiliated with Bethesda or The Wand Company.
