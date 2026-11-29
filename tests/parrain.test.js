// Le Parrain : réponses pré-écrites, matching sur mots entiers, l'expression la plus précise gagne.
// Lancer avec : npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getParrainResponse, THEMES_PARRAIN } = require('../.test-build/src/utils/parrainAI.js');

const titre = (q) => getParrainResponse(q, null).text.split('\n')[0];

const CAS = [
  ['Ma carte Vitale', /santé/i],
  ['ma carte bancaire a été volée', /opposition/i],
  ['Ma carte bancaire est perdue', /opposition/i],
  ["c'est quoi le taux d'usure ?", /Crédit/],
  ['il me faut un garant pour mon appart', /Garant/],
  ['je suis dans une école privée', /bourse/i],
  ["comment faire l'état des lieux", /premier appart/i],
  ['comment payer moins de loyer', /APL/],
  ["qu'est-ce que l'APL ?", /APL/],
  ['Je dois déclarer mes impôts ?', /impôts/i],
  ['yo', /Salut/],
];

for (const [question, attendu] of CAS) {
  test(`Parrain : « ${question} »`, () => {
    assert.match(titre(question), attendu);
  });
}

test('Parrain : « yoga » et « toyota » ne déclenchent plus la salutation', () => {
  for (const q of ['yoga', 'toyota', 'je fais du yoga']) {
    assert.doesNotMatch(titre(q), /Salut/);
  }
});

test('Parrain : sans mot-clé reconnu, il propose des thèmes', () => {
  assert.match(getParrainResponse('blablabla', null).text, /thème/);
});

test('Parrain guidé : chaque question toute prête a une vraie réponse', () => {
  for (const theme of THEMES_PARRAIN) {
    assert.ok(theme.questions.length > 0, theme.id);
    for (const q of theme.questions) {
      assert.doesNotMatch(getParrainResponse(q, null).text, /pas sûr d'avoir compris/, q);
    }
  }
});
