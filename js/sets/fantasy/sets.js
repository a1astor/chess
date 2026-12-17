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
})(typeof window !== 'undefined' ? window : globalThis);
