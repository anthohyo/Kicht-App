// La landing (public/bienvenue/index.html) embarque une copie de la règle APL
// pour son mini-simulateur. Ce test vérifie que la copie ne diverge pas.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { evaluerAPL, SEUIL_APL_PROBABLE, SEUIL_APL_PEU_PROBABLE, ABATTEMENT_APPRENTI_APL } = require('../.test-build/src/data/aidesData.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'bienvenue', 'index.html'), 'utf8');

test('la landing reprend les mêmes seuils APL que l\'app', () => {
  assert.match(html, new RegExp(`SEUIL_APL_PROBABLE = ${SEUIL_APL_PROBABLE};`));
  assert.match(html, new RegExp(`SEUIL_APL_PEU_PROBABLE = ${SEUIL_APL_PEU_PROBABLE};`));
  assert.match(html, new RegExp(`ABATTEMENT_APPRENTI_APL = ${ABATTEMENT_APPRENTI_APL};`));
});

test('le simulateur de la landing donne les mêmes fourchettes APL que l\'app', () => {
  const src = html.match(/function fourchette[\s\S]*?\n  function evaluerAPL[\s\S]*?\n  }\n/)[0];
  const ctx = {};
  vm.runInNewContext(`const SEUIL_APL_PROBABLE=${SEUIL_APL_PROBABLE};const SEUIL_APL_PEU_PROBABLE=${SEUIL_APL_PEU_PROBABLE};${src};this.evaluerAPL=evaluerAPL;`, ctx);
  for (const revenu of [0, 300, 499, 500, 800, 999, 1000, 1200, 1499, 1500, 2500]) {
    for (const loyer of [0, 250, 500, 900]) {
      const app = evaluerAPL(revenu, loyer);
      const page = ctx.evaluerAPL(revenu, loyer);
      assert.equal(page.niveau, app.niveau, `${revenu} / ${loyer}`);
      assert.deepEqual(page.f && { min: page.f.min, max: page.f.max }, app.f && { min: app.f.min, max: app.f.max }, `${revenu} / ${loyer}`);
    }
  }
});

test('la landing ne charge rien de l\'extérieur (ni police, ni traceur)', () => {
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="https?:|@import|fonts\.googleapis/);
});
