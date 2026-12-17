// =============================================================================
//  Name: Lockpick
//  Author: BoS-Grim
//  License: MIT
//  Repository: https://github.com/CodyTolene/pip-boy-3000-mk-v-apps
// =============================================================================
//  Find the sweet spot with the bobby pin, then turn the lock. Turn too far
//  in the wrong spot and the pin strains, then snaps. Pick as many locks as
//  you can before you run out of bobby pins.

(function (): void {
  if (Pip.removeSubmenu) Pip.removeSubmenu();
  delete Pip.removeSubmenu;
  if (Pip.remove) Pip.remove();
  delete Pip.remove;

  let G: Graphics | undefined = Graphics.createArrayBuffer(400, 300, 2, {
    msb: true,
    buffer: E.toArrayBuffer(E.memoryArea(0x10000000 + 32768, 30000)),
  });
  G.flip = (): void => {
    if (G) Pip.blitImage(G, 40, 11);
  };

  const DIR = 'USER/LOCKPICK';
  const BEST_FILE = 'USER/LOCKPICK/BEST.TXT';
  const CX = 200;
  const CY = 168;
  const D2R = Math.PI / 180;
  const TIERS = ['NOVICE', 'ADVANCED', 'EXPERT', 'MASTER'];
  // Per tier: sweet-spot half width (degrees) and strains a pin survives.
  const TOL = [15, 10, 6, 3];
  const HP = [4, 3, 3, 2];
  const START_PINS = 5;
  const PIN_STEP = 3;
  const TURN_STEP = 10;

  // Screens
  const TITLE: LockpickScreen = 0;
  const PLAY: LockpickScreen = 1;
  const FX: LockpickScreen = 2;
  const OVER: LockpickScreen = 3;

  let screen: LockpickScreen = TITLE,
    menu = 0,
    pins = START_PINS,
    picked = 0,
    best = 0,
    newBest = false,
    tier = 0,
    sweet = 90,
    pin = 90,
    turn = 0,
    hp = 4,
    shake = 0,
    fxText = '',
    fxNext = false,
    lastKnob = 0,
    ask = false,
    askSel = 0,
    askAt = 0,
    flipInterval: number | undefined,
    fxTimeout: number | undefined,
    exitTimeout: number | undefined,
    // Set by exit(): unhook() then leaves the screen as it is.
    keep = false;

  // Reused point buffer for polygons (no allocation while drawing).
  let P: Int16Array | undefined = new Int16Array(8);

  function sfx(name: PipBuiltinAudioName): void {
    if (!Pip.streamPlaying()) Pip.audioStartVar(Pip.audioBuiltin(name));
  }

  function loadBest(): void {
    try {
      const s = require('fs').readFileSync(BEST_FILE);
      best = s ? parseInt(s, 10) || 0 : 0;
    } catch (e) {
      best = 0; // No save yet, or no SD card: start from zero.
    }
  }

  function saveBest(): void {
    try {
      try {
        require('fs').mkdir(DIR);
      } catch (e) {
        // Folder already exists.
      }
      require('fs').writeFileSync(BEST_FILE, '' + best);
    } catch (e) {
      // No SD card: the best score just isn't kept.
    }
  }

  // How far the lock may turn with the pin where it is now.
  function allowed(): number {
    const d = Math.abs(pin - sweet) - TOL[tier];
    if (d <= 0) return 90;
    return E.clip(80 - d * 2, 5, 80);
  }

  function newLock(): void {
    tier = Math.min(3, Math.floor(picked / 3));
    sweet = PIN_STEP * (5 + Math.floor(Math.random() * 51)); // 15..165
    pin = 90;
    turn = 0;
    hp = HP[tier];
    ask = false;
  }

  function newRun(): void {
    pins = START_PINS;
    picked = 0;
    newBest = false;
    newLock();
    screen = PLAY;
  }

  function drawHud(): void {
    if (!G) return;
    G.setFontMonofonto18().setColor(3).setFontAlign(-1, 0);
    G.drawString('PINS ' + pins, 62, 26);
    G.setFontAlign(1, 0).drawString('LOCKS ' + picked, 338, 26);
    G.setColor(2).drawString(TIERS[tier], 338, 50);
    // Pin condition: one box per strain left.
    for (let i = 0; i < HP[tier]; i++) {
      const x = 62 + i * 16;
      if (i < hp) G.setColor(3).fillRect(x, 44, x + 11, 55);
      else G.setColor(1).drawRect(x, 44, x + 11, 55);
    }
  }

  function drawLock(): void {
    'ram';
    if (!G || !P) return;
    const r = (turn + shake) * D2R;
    const ux = Math.sin(r);
    const uy = -Math.cos(r);
    const rx = Math.cos(r);
    const ry = Math.sin(r);

    // Housing and tumbler
    G.setColor(1).fillCircle(CX, CY, 100);
    G.setColor(3).drawCircle(CX, CY, 100).drawCircle(CX, CY, 99);
    G.setColor(2).fillCircle(CX, CY, 64);
    G.setColor(3).drawCircle(CX, CY, 64);

    // Tumbler marks, so the turn is easy to see
    for (let i = 0; i < 4; i++) {
      const a = r + i * Math.PI * 0.5;
      const sx = Math.sin(a);
      const sy = -Math.cos(a);
      G.setColor(0).drawLine(
        CX + sx * 54,
        CY + sy * 54,
        CX + sx * 62,
        CY + sy * 62,
      );
    }

    // Keyhole: round top plus a tapered slot, turning with the lock
    G.setColor(0).fillCircle(CX + ux * 14, CY + uy * 14, 11);
    P[0] = CX + ux * 14 - rx * 5;
    P[1] = CY + uy * 14 - ry * 5;
    P[2] = CX + ux * 14 + rx * 5;
    P[3] = CY + uy * 14 + ry * 5;
    P[4] = CX - ux * 30 + rx * 10;
    P[5] = CY - uy * 30 + ry * 10;
    P[6] = CX - ux * 30 - rx * 10;
    P[7] = CY - uy * 30 - ry * 10;
    G.fillPoly(P);

    // Screwdriver: thin shaft into the keyhole, handle out to the lower right
    const sa = (80 + (turn + shake) * 0.6) * D2R;
    const dx = Math.cos(sa);
    const dy = Math.sin(sa);
    G.setColor(3).drawLine(CX, CY, CX + dx * 72, CY + dy * 72);
    G.drawLine(CX + dy, CY - dx, CX + dx * 72 + dy, CY + dy * 72 - dx);
    P[0] = CX + dx * 70 + dy * 6;
    P[1] = CY + dy * 70 - dx * 6;
    P[2] = CX + dx * 112 + dy * 6;
    P[3] = CY + dy * 112 - dx * 6;
    P[4] = CX + dx * 112 - dy * 6;
    P[5] = CY + dy * 112 + dx * 6;
    P[6] = CX + dx * 70 - dy * 6;
    P[7] = CY + dy * 70 + dx * 6;
    G.setColor(1).fillPoly(P);
    G.setColor(3).drawPoly(P, true);

    // Bobby pin: 0 deg points left, 90 up, 180 right. Its inner end sits in
    // the round part of the keyhole and follows it as the lock turns.
    const pa = pin * D2R;
    const bx = -Math.cos(pa);
    const by = -Math.sin(pa);
    const j = shake ? (shake > 0 ? 2 : -2) : 0;
    const hx = CX + ux * 14;
    const hy = CY + uy * 14;
    const ex = hx + bx * 124 + j;
    const ey = hy + by * 124;
    G.setColor(3).drawLine(hx, hy, ex, ey);
    G.drawLine(hx - by, hy + bx, ex - by, ey + bx);
    // Bent tip at the inner end
    G.drawLine(hx, hy, hx + by * 7, hy - bx * 7);
  }

  function drawPlay(): void {
    if (!G) return;
    G.clear();
    drawHud();
    drawLock();
    if (screen === FX) {
      G.setColor(0).fillRect(96, CY - 24, 304, CY + 24);
      G.setColor(3).drawRect(96, CY - 24, 304, CY + 24);
      G.setFontMonofonto28().setFontAlign(0, 0).drawString(fxText, CX, CY);
    } else if (ask) {
      // Give up? The choice is lit; either wheel moves it, a press picks it.
      G.setColor(0).fillRect(70, 112, 330, 224);
      G.setColor(3).drawRect(70, 112, 330, 224);
      G.setFontMonofonto18().setFontAlign(0, 0);
      G.drawString('GIVE UP THE RUN?', CX, 132);
      for (let i = 0; i < 2; i++) {
        const y = 164 + i * 32;
        if (i === askSel) G.setColor(3).fillRect(90, y - 13, 310, y + 13);
        G.setColor(i === askSel ? 0 : 3);
        G.drawString(i ? 'GIVE UP' : 'KEEP PLAYING', CX, y);
      }
    }
    G.flip();
  }

  function drawTitle(): void {
    if (!G) return;
    G.clear();
    G.setColor(3).setFontMonofonto36().setFontAlign(0, 0);
    G.drawString('LOCKPICK', 200, 62);
    // Small keyhole emblem
    G.setColor(2).fillCircle(200, 116, 20);
    G.setColor(0).fillCircle(200, 110, 6).fillRect(197, 112, 203, 128);
    G.setFontMonofonto23();
    for (let i = 0; i < 2; i++) {
      const y = 170 + i * 36;
      if (i === menu) {
        G.setColor(1).fillRect(130, y - 15, 270, y + 15);
        G.setColor(3).drawRect(130, y - 15, 270, y + 15);
      }
      G.setColor(3).drawString(i ? 'EXIT' : 'START', 200, y);
    }
    G.setFontMonofonto18().setColor(2);
    G.drawString('BEST: ' + best + ' LOCKS', 200, 236);
    G.setFontMonofonto16();
    G.drawString('TOP WHEEL: PIN  LEFT WHEEL: TURN', 200, 262);
    G.flip();
  }

  function drawOver(): void {
    if (!G) return;
    G.clear();
    G.setColor(3).setFontMonofonto36().setFontAlign(0, 0);
    G.drawString('OUT OF PINS', 200, 80);
    G.setFontMonofonto23().drawString('LOCKS PICKED: ' + picked, 200, 140);
    G.setColor(2).drawString(newBest ? 'NEW BEST!' : 'BEST: ' + best, 200, 176);
    G.setFontMonofonto16().drawString('PRESS LEFT WHEEL', 200, 236);
    G.flip();
  }

  function draw(): void {
    if (screen === TITLE) drawTitle();
    else if (screen === OVER) drawOver();
    else drawPlay();
  }

  // Runs when an effect (strain wobble, pin snap, unlock) finishes.
  function onFx(): void {
    fxTimeout = undefined;
    if (shake) {
      shake = shake > 0 ? -shake : 0;
      if (shake) fxTimeout = setTimeout(onFx, 60);
      draw();
      return;
    }
    if (screen !== FX) return;
    if (fxNext) {
      newLock();
      screen = PLAY;
    } else if (pins > 0) {
      turn = 0;
      hp = HP[tier];
      screen = PLAY;
    } else {
      if (picked > best) {
        best = picked;
        newBest = true;
        saveBest();
      }
      screen = OVER;
    }
    draw();
  }

  function startFx(text: string, next: boolean, ms: number): void {
    if (fxTimeout) clearTimeout(fxTimeout);
    shake = 0;
    fxText = text;
    fxNext = next;
    screen = FX;
    draw();
    fxTimeout = setTimeout(onFx, ms);
  }

  function turnLock(dir: number): void {
    'ram';
    if (dir < 0) {
      if (turn > 0) {
        turn = Math.max(0, turn - TURN_STEP);
        Pip.knob1Click(-1);
      }
      draw();
      return;
    }
    const max = allowed();
    const want = turn + TURN_STEP;
    if (want <= max) {
      turn = want;
      Pip.knob1Click(1);
      if (turn >= 90) {
        turn = 90;
        picked++;
        if (tier >= 2) pins++; // Hard locks pay back a pin
        sfx('OK');
        startFx('UNLOCKED', true, 1200);
        return;
      }
      draw();
      return;
    }
    // Lock jams: the pin takes the strain.
    turn = max;
    hp--;
    if (hp <= 0) {
      pins--;
      sfx('COLUMN');
      startFx('PIN BROKE', false, 900);
      return;
    }
    sfx('CLICK');
    shake = 4;
    if (fxTimeout) clearTimeout(fxTimeout);
    fxTimeout = setTimeout(onFx, 60);
    draw();
  }

  function movePin(dir: number): void {
    'ram';
    const n = E.clip(pin + dir * PIN_STEP, 0, 180);
    if (n === pin) return;
    pin = n;
    Pip.knob2Click(dir);
    turn = 0; // Moving the pin lets the lock spring back.
    draw();
  }

  function unhook(): void {
    if (flipInterval) clearInterval(flipInterval);
    flipInterval = undefined;
    if (fxTimeout) clearTimeout(fxTimeout);
    fxTimeout = undefined;
    if (exitTimeout) clearTimeout(exitTimeout);
    exitTimeout = undefined;
    Pip.removeListener('knob1', onKnob1);
    Pip.removeListener('knob2', onKnob2);
    Pip.removeListener('torch', onTorch);
    if (G) Pip.audioStop();
    G = undefined;
    P = undefined;
    delete (Pip as LockpickPipFooter).hideFooter;
    if (!keep) g.clear();
  }

  // Back to INV > APPS.
  // - The screen is not left black while the apps list is rebuilt (about half
  //   a second with 26 apps): a one-line frame goes up first and unhook() is
  //   told to leave the screen alone. The list is drawn over the line.
  // - showMainMenu() alone leaves the mode unset, and the menu's next tick
  //   then opens the first INV page and throws away the list submenuApps()
  //   has just built. Setting the mode and the page first, as the Caravan
  //   port does, makes the menu stay on APPS. If the page table is not as
  //   expected the mode is cleared and the menu opens as it always did.
  function exit(): void {
    exitTimeout = undefined;
    if (G) {
      G.clear();
      G.setFontMonofonto23()
        .setFontAlign(0, 0)
        .setColor(3)
        .drawString('RETURNING TO APPS', 200, 150);
      G.flip();
      keep = true;
    }
    if (Pip.remove) Pip.remove();
    delete Pip.remove;
    if (typeof submenuApps === 'function') {
      showMainMenu();
      try {
        const at = Object.keys(
          (MODEINFO[2] as LockpickModeInfo).submenu,
        ).indexOf('APPS');
        if (at >= 0) {
          Pip.mode = 2;
          sm0 = at;
          drawHeader(2);
          drawFooter();
          submenuApps();
        }
      } catch (e) {
        (Pip as LockpickPipMode).mode = null;
      }
    } else E.reboot();
  }

  // Left wheel: positive = up, 0 = press.
  function onKnob1(dir: KnobDirection): void {
    'ram';
    const t = getTime();
    if (t - lastKnob < 0.03) return;
    lastKnob = t;
    if (screen === TITLE) {
      if (dir) {
        Pip.knob1Click(dir);
        menu = menu ? 0 : 1;
        draw();
      } else if (menu) {
        if (!exitTimeout) exitTimeout = setTimeout(exit, 10);
      } else {
        sfx('OK');
        newRun();
        draw();
      }
    } else if (screen === PLAY) {
      if (ask) {
        // The wheel is often still moving as the press lands: wait a moment.
        if (t - askAt < 0.35) return;
        if (dir) {
          Pip.knob1Click(dir);
          askSel = askSel ? 0 : 1;
        } else {
          ask = false;
          if (askSel) {
            screen = TITLE;
            menu = 0;
          }
        }
        draw();
      } else if (dir) turnLock(dir);
      else {
        ask = true;
        askSel = 0;
        askAt = t;
        draw();
      }
    } else if (screen === OVER && !dir) {
      screen = TITLE;
      menu = 0;
      draw();
    }
  }

  // Top wheel: positive = right.
  function onKnob2(dir: KnobDirection): void {
    'ram';
    if (!dir) return;
    if (screen === TITLE) {
      Pip.knob2Click(dir);
      menu = menu ? 0 : 1;
      draw();
    } else if (screen === PLAY) {
      if (!ask) movePin(dir);
      else if (getTime() - askAt >= 0.35) {
        Pip.knob2Click(dir);
        askSel = askSel ? 0 : 1;
        draw();
      }
    }
  }

  function onTorch(): void {
    Pip.brightness = [1, 5, 10, 15, 20].find((v) => v > Pip.brightness) || 1;
    Pip.updateBrightness();
  }

  Pip.remove = unhook;
  loadBest();
  g.clear();
  // Keep the firmware's status bar off the screen while the game runs. The
  // firmware redraws it whenever USB power comes or goes (and for alarms),
  // even over a running app; the game's next frame then covers all but the
  // bar's lowest four rows, which stay at the very bottom of the screen.
  (Pip as LockpickPipFooter).hideFooter = true;
  draw();
  Pip.on('knob1', onKnob1);
  Pip.on('knob2', onKnob2);
  Pip.on('torch', onTorch);
  flipInterval = setInterval(() => {
    if (Pip.sleeping || (global.BTN_POWER && BTN_POWER.read())) unhook();
    else if (G) G.flip();
  }, 50);
})();
