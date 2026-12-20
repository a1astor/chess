/* ==========================================================================
 *  Фэнтези-наборы: каждая сторона доски — своя фракция.
 *  Свою пару можно собрать так же (например, в своём файле набора):
 *    LC.Fantasy.makeSet({ id: 'orcs-undead', name: 'Орки против нежити', white: 'orcs', black: 'undead' });
 * ========================================================================== */
(function (root) {
  'use strict';
  const F = root.LC.Fantasy;

  F.makeSet({
    id: 'humans-orcs',
    name: 'Люди против орков',
    white: 'humans',
    black: 'orcs',
    boardTheme: { light: '#cdbb8f', dark: '#8a7350', frame: '#2e2418', coordLight: '#8a7350', coordDark: '#e6d6b0', texture: 'stone' }
  });

  if (F.factions.elves && F.factions.undead) {
    F.makeSet({
      id: 'elves-undead',
      name: 'Эльфы против нежити',
      white: 'elves',
      black: 'undead',
      boardTheme: { light: '#b7c2ae', dark: '#6b7b66', frame: '#1c231e', coordLight: '#6b7b66', coordDark: '#dfe6d8', texture: 'stone' }
    });
  }

  if (F.factions.tinpatrol && F.factions.tinmars) {
    F.makeSet({
      id: 'tin-toys',
      name: 'Заводные жестянки',
      white: 'tinpatrol',
      black: 'tinmars',
      boardTheme: { light: '#ede3cb', dark: '#5f93a3', frame: '#262b36', coordLight: '#5f93a3', coordDark: '#f3ead6', texture: 'plain' }
    });
  }

  if (F.factions.snowmen && F.factions.gingerbread) {
    F.makeSet({
      id: 'winter',
      name: 'Снеговики против пряничных человечков',
      white: 'snowmen',
      black: 'gingerbread',
      boardTheme: { light: '#f1f6fb', dark: '#9cc4e0', frame: '#6b3f22', coordLight: '#5f8fb5', coordDark: '#f6fafd', texture: 'snow', weather: 'snow', fxGlow: 0.15 }
    });
  }

  if (F.factions.greeks && F.factions.egyptians) {
    F.makeSet({
      id: 'gods',
      name: 'Боги древнего мира: Греция против Египта',
      white: 'greeks',
      black: 'egyptians',
      boardTheme: { light: '#f3efe6', dark: '#4a6aa8', frame: '#c79f5c', coordLight: '#4a6aa8', coordDark: '#f3efe6', texture: 'marble', frameTexture: 'sand', fxGlow: 0.45 }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
