/**
 * Types for the Lockpick game (`games/lockpick`, `storage/APP.ts`).
 */

/** Which screen is showing: 0 title, 1 playing, 2 effect, 3 game over. */
type LockpickScreen = 0 | 1 | 2 | 3;

/** One entry of the OS page table (MODEINFO), as far as exit() reads it. */
interface LockpickModeInfo {
  /** The mode's submenu pages, by name. */
  submenu: Record<string, PipValue>;
}

/** Pip.mode as exit() writes it. */
interface LockpickPipMode {
  /** The current mode; exit() clears it when INV > APPS cannot be opened. */
  mode: number | null;
}

/** Pip.hideFooter: the firmware does not send its status bar to the screen while this is set. */
interface LockpickPipFooter {
  hideFooter?: boolean;
}
