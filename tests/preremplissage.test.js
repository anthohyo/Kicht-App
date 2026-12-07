// Les réponses du simulateur de la landing arrivent dans l'onboarding de l'app.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { lirePreremplissage } = require('../.test-build/src/utils/preremplissage.js');

test('lit les réponses du simulateur', () => {
  assert.deepEqual(lirePreremplissage('#depuis=simulateur&statut=apprenti&logement=coloc&revenu=1700&loyer=800'),
    { status: 'apprenti', housingType: 'coloc', revenu: 1700, loyer: 800 });
  assert.equal(lirePreremplissage('#depuis=simulateur&statut=recherche').status, 'recherche_emploi');
});

test('ignore ce qui ne vient pas du simulateur ou est invalide', () => {
  assert.equal(lirePreremplissage(''), null);
  assert.equal(lirePreremplissage('#statut=apprenti'), null);
  assert.deepEqual(lirePreremplissage('#depuis=simulateur&statut=pirate&logement=chateau&revenu=-5&loyer=abc'), {});
  assert.equal(lirePreremplissage('#depuis=simulateur&revenu=999999').revenu, undefined);
});

test('pas de loyer quand on vit chez ses parents', () => {
  assert.deepEqual(lirePreremplissage('#depuis=simulateur&logement=parents&loyer=500'), { housingType: 'parents' });
});

test('la landing envoie bien les champs que l\'app sait lire', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../public/bienvenue/index.html'), 'utf8');
  for (const champ of ['depuis: \'simulateur\'', 'statut:', 'logement:', 'revenu:', 'loyer:']) assert.ok(html.includes(champ), champ);
  for (const v of ['etudiant', 'apprenti', 'salarie', 'recherche', 'seul', 'coloc', 'crous', 'parents']) {
    assert.ok(html.includes(`data-v="${v}"`), v);
    assert.ok(Object.keys(lirePreremplissage(`#depuis=simulateur&statut=${v}&logement=${v}`)).length > 0, v);
  }
});
