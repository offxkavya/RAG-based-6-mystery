import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CHEMICAL_DATABASE } from '../src/services/chemicalDb.ts';
import { evaluateReaction } from '../src/services/reactionEngine.ts';
import { evaluateSafety } from '../src/services/safetyClassifier.ts';
import { parseNaturalLanguageInput } from '../src/services/nlpParser.ts';
import { searchKnowledgeBase } from '../src/services/ragService.ts';
import {
  VIVA_QUESTIONS,
  getAverageMastery,
  getInitialMastery,
  getWeakestCategory,
  selectAdaptiveQuestion,
  updateMastery
} from '../src/services/quizService.ts';
import { describeColor, generateReportStructure } from '../src/services/reportGenerator.ts';

describe('chemicalDb', () => {
  it('stores matching keys and required metadata for every reagent', () => {
    const entries = Object.entries(CHEMICAL_DATABASE);
    assert.ok(entries.length >= 40, 'Expected at least 40 syllabus reagents');

    for (const [key, chem] of entries) {
      assert.equal(chem.id, key);
      assert.ok(chem.name.trim().length > 0, `Missing name for ${key}`);
      assert.ok(chem.formula.trim().length > 0, `Missing formula for ${key}`);
      assert.ok(chem.synonyms.length > 0, `Missing synonyms for ${key}`);
    }
  });
});

describe('reactionEngine', () => {
  it('evaluates Biuret protein test before generic Cu(OH)2 precipitation', () => {
    const outcome = evaluateReaction(['egg_albumin', 'na_oh', 'cu_so4'], 25, ['add']);
    assert.equal(outcome.identifiedIon, 'protein');
    assert.match(outcome.inference, /Biuret/i);
    assert.equal(outcome.color, '#7c3aed');
  });

  it('distinguishes cold vs heated Fehling test for glucose and negative sucrose', () => {
    const cold = evaluateReaction(['glucose_sol', 'cu_so4', 'na_oh'], 25, ['add']);
    assert.equal(cold.precipitate.present, false);
    assert.match(cold.inference, /Heat/i);

    const hot = evaluateReaction(['glucose_sol', 'cu_so4', 'na_oh'], 75, ['add', 'heat']);
    assert.equal(hot.identifiedIon, 'reducing_sugar');
    assert.equal(hot.precipitate.present, true);
    assert.equal(hot.precipitate.color, '#dc2626');

    const sucrose = evaluateReaction(['sucrose_sol', 'cu_so4', 'na_oh'], 80, ['add', 'heat']);
    assert.equal(sucrose.precipitate.present, false);
    assert.match(sucrose.inference, /Non-reducing/i);
  });

  it('handles Pb2+ confirmatory tests (PbCl2 solubility, golden spangles, chromate)', () => {
    const coldCl = evaluateReaction(['pb_no3_2', 'dil_hcl'], 25, []);
    assert.equal(coldCl.precipitate.present, true);
    assert.equal(coldCl.identifiedIon, 'Pb2+');

    const hotCl = evaluateReaction(['pb_no3_2', 'dil_hcl'], 80, ['heat']);
    assert.equal(hotCl.precipitate.present, false);

    const chromate = evaluateReaction(['pb_no3_2', 'k2_cro4'], 25, []);
    assert.equal(chromate.precipitate.present, true);
    assert.match(chromate.precipitate.details, /PbCrO4/);
  });

  it('handles Al3+ Lake Test, Ni2+ DMG, NO3- Brown Ring and CO3(2-) lime water', () => {
    const lake = evaluateReaction(['al_cl3', 'blue_litmus', 'nh4_oh'], 25, []);
    assert.equal(lake.identifiedIon, 'Al3+');
    assert.equal(lake.precipitate.color, '#2563eb');

    const dmg = evaluateReaction(['ni_so4', 'nh4_oh', 'dmg_reagent'], 25, []);
    assert.equal(dmg.identifiedIon, 'Ni2+');
    assert.equal(dmg.precipitate.color, '#e11d48');

    const brownRing = evaluateReaction(['k_no3', 'fe_so4_aq', 'conc_h2so4'], 25, []);
    assert.equal(brownRing.identifiedIon, 'NO3-');
    assert.match(brownRing.precipitate.details, /Brown ring/i);

    const limeWater = evaluateReaction(['na2_co3', 'lime_water'], 25, []);
    assert.equal(limeWater.identifiedIon, 'CO32-');
    assert.equal(limeWater.precipitate.present, true);
  });

  it('models KMnO4 titration stages: oxalic heating, in-progress, endpoint, and over-titrated', () => {
    const coldOxalic = evaluateReaction(['oxalic_acid', 'dil_h2so4', 'k_mn_o4_aq'], 25, [], 5);
    assert.match(coldOxalic.inference, /Slow reaction/i);

    const progress = evaluateReaction(['fe_so4_aq', 'dil_h2so4', 'k_mn_o4_aq'], 25, [], 4);
    assert.match(progress.inference, /in progress/i);

    const endpoint = evaluateReaction(['fe_so4_aq', 'dil_h2so4', 'k_mn_o4_aq'], 25, [], 10.2);
    assert.equal(endpoint.identifiedIon, 'Fe2+');
    assert.match(endpoint.inference, /Endpoint reached/i);

    const over = evaluateReaction(['fe_so4_aq', 'dil_h2so4', 'k_mn_o4_aq'], 25, [], 18);
    assert.match(over.inference, /Over-titrated/i);
  });

  it('supports acid-base indicators and gas tests', () => {
    const basePink = evaluateReaction(['phenolphthalein', 'na_oh'], 25, []);
    assert.equal(basePink.color, '#ec4899');

    const acidRed = evaluateReaction(['methyl_orange', 'dil_hcl'], 25, []);
    assert.equal(acidRed.color, '#ef4444');

    const br2 = evaluateReaction(['k_br', 'conc_h2so4'], 25, []);
    assert.equal(br2.gas.name, 'Br2');

    const i2 = evaluateReaction(['k_i', 'conc_h2so4'], 25, []);
    assert.equal(i2.gas.name, 'I2');
  });
});

describe('safetyClassifier', () => {
  it('flags high-danger hydration, HCN, and thermal nitration hazards', () => {
    const waterAcid = evaluateSafety(['conc_h2so4', 'water'], ['add']);
    assert.equal(waterAcid.isSafe, false);
    assert.equal(waterAcid.dangerLevel, 'high');

    const hcn = evaluateSafety(['k4_fe_cn_6', 'conc_hcl'], ['add']);
    assert.equal(hcn.isSafe, false);
    assert.equal(hcn.dangerLevel, 'high');

    const nitration = evaluateSafety(['conc_hno3', 'phenol_pure'], ['heat']);
    assert.equal(nitration.isSafe, false);
    assert.equal(nitration.dangerLevel, 'high');
  });

  it('flags medium-danger Cl2, Br2, and I2 hazards and low-danger chromate caution', () => {
    const cl2 = evaluateSafety(['k_mn_o4_aq', 'dil_hcl'], ['add']);
    assert.equal(cl2.isSafe, false);
    assert.equal(cl2.dangerLevel, 'medium');

    const br2 = evaluateSafety(['conc_h2so4', 'k_br'], ['add']);
    assert.equal(br2.isSafe, false);
    assert.equal(br2.dangerLevel, 'medium');

    const cr = evaluateSafety(['k2_cro4', 'pb_no3_2'], ['add']);
    assert.equal(cr.isSafe, true);
    assert.equal(cr.dangerLevel, 'low');
  });
});

describe('nlpParser', () => {
  it('detects command shortcuts and keeps conceptual questions as RAG queries', () => {
    const cmd = parseNaturalLanguageInput('test for nickel');
    assert.equal(cmd.queryType, 'action');
    assert.equal(cmd.action, 'add');
    assert.deepEqual(cmd.chemicals, ['ni_so4', 'nh4_oh', 'dmg_reagent']);

    const copper = parseNaturalLanguageInput('copper test');
    assert.equal(copper.excess, true);

    const question = parseNaturalLanguageInput('How do I test for Lead (Pb2+) ions?');
    assert.equal(question.queryType, 'question');
  });

  it('flags sulfate/sulfite and nitrate/nitrite ambiguities', () => {
    const s = parseNaturalLanguageInput('compare sulfate and sulfite');
    assert.ok(s.clarificationNeeded);

    const n = parseNaturalLanguageInput('nitrate or nitrite test');
    assert.ok(n.clarificationNeeded);
  });
});

describe('ragService', () => {
  it('retrieves accurate syllabus entries for core queries and falls back cleanly', () => {
    const oxalic = searchKnowledgeBase('Why do we heat oxalic acid in KMnO4 titration?');
    assert.match(oxalic.answer, /autocatalyst/i);
    assert.ok(oxalic.citations.length > 0);

    const diff = searchKnowledgeBase('How do I distinguish carbonate from sulfite?');
    assert.match(diff.answer, /K2Cr2O7/i);

    const daniell = searchKnowledgeBase('Explain Daniell cell salt bridge and Nernst equation');
    assert.match(daniell.answer, /1\.10 V/);

    const fallback = searchKnowledgeBase('quantum gravity black hole');
    assert.equal(fallback.retrievedDocs.length, 0);
  });
});

describe('quizService', () => {
  it('updates BKT mastery probabilistically and selects weakest category', () => {
    const init = getInitialMastery();
    assert.equal(init.cations, 0.15);

    const increased = updateMastery(0.15, true);
    const decreased = updateMastery(0.8, false);
    assert.ok(increased > 0.15 && increased < 0.99);
    assert.ok(decreased < 0.8 && decreased > 0.01);

    const skewed = { ...init, cations: 0.9, anions: 0.9, titrations: 0.9, organic_tests: 0.9, colloids: 0.9, kinetics: 0.05 };
    assert.equal(getWeakestCategory(skewed), 'kinetics');
    assert.ok(getAverageMastery(skewed) > 0.7);
    const nextQ = selectAdaptiveQuestion(skewed);
    assert.equal(nextQ.category, 'kinetics');
    assert.ok(VIVA_QUESTIONS.length >= 20);
  });
});

describe('reportGenerator', () => {
  it('maps hex colors to readable names and classifies organic and titration reports', () => {
    assert.equal(describeColor('#e11d48'), 'cherry-red');
    assert.equal(describeColor('rgba(255, 255, 255, 0.2)'), 'colorless');

    const proteinOutcome = evaluateReaction(['egg_albumin', 'na_oh', 'cu_so4'], 25, []);
    const proteinReport = generateReportStructure(['Added Egg Albumin Sol'], [proteinOutcome], proteinOutcome);
    assert.match(proteinReport.aim, /Organic Functional Group/i);
    assert.match(proteinReport.result, /Protein/i);

    const titrOutcome = evaluateReaction(['fe_so4_aq', 'dil_h2so4', 'k_mn_o4_aq'], 25, [], 10.4);
    const titrReport = generateReportStructure(['Titrated KMnO4'], [titrOutcome], titrOutcome);
    assert.match(titrReport.aim, /Redox Titration/i);
  });
});
