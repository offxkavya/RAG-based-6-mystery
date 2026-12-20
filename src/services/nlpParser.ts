import { CHEMICAL_DATABASE } from './chemicalDb';

export interface ParseResult {
  action: 'add' | 'heat' | 'stir' | 'filter' | 'titrate' | 'unknown' | 'help' | 'clear';
  chemicals: string[]; // matched chemical IDs
  queryType: 'action' | 'question';
  confidence: number;
  excess?: boolean;
  clarificationNeeded?: string;
  originalText: string;
}

export function parseNaturalLanguageInput(text: string): ParseResult {
  const normalized = text.toLowerCase().trim();
  const result: ParseResult = {
    action: 'unknown',
    chemicals: [],
    queryType: 'question',
    confidence: 0,
    excess: /\bexcess\b/.test(normalized),
    originalText: text
  };

  if (!normalized) {
    return result;
  }

  // 1. Determine Action keywords
  let action: ParseResult['action'] = 'unknown';
  if (/\b(add|mix|pour|combine|put|introduce|drop)\b/.test(normalized)) {
    action = 'add';
  } else if (/\b(heat|boil|warm|burn|flame|temp)\b/.test(normalized)) {
    action = 'heat';
  } else if (/\b(stir|shake|agitate|spin|swirl)\b/.test(normalized)) {
    action = 'stir';
  } else if (/\b(filter|decant|separate|strain)\b/.test(normalized)) {
    action = 'filter';
  } else if (/\b(titrate|titration|endpoint|burette|neutralize)\b/.test(normalized)) {
    action = 'titrate';
  } else if (/\b(clear|reset|clean|empty|wash)\b/.test(normalized)) {
    action = 'clear';
  } else if (/\b(help|viva|guide|how to|menu|options)\b/.test(normalized)) {
    action = 'help';
  }

  result.action = action;

  // 2. Identify Chemicals from Database synonyms (longest synonyms first for accuracy)
  const matchedChemicals: string[] = [];
  for (const [chemId, chem] of Object.entries(CHEMICAL_DATABASE)) {
    const sortedSynonyms = [...chem.synonyms].sort((a, b) => b.length - a.length);
    for (const synonym of sortedSynonyms) {
      const escaped = escapeRegExp(synonym);
      const hasFormulaPunct = /[()[\]]/.test(synonym);
      const regex = hasFormulaPunct
        ? new RegExp(escaped, 'i')
        : new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
      if (regex.test(normalized)) {
        matchedChemicals.push(chemId);
        break;
      }
    }
  }

  result.chemicals = Array.from(new Set(matchedChemicals));

  // 3. Resolve Ambiguities (e.g. "sulfate" vs "sulfite" or "nitrate" vs "nitrite")
  if (normalized.includes('sulfate') && normalized.includes('sulfite')) {
    result.clarificationNeeded = 'Did you mean "sulfate" (SO4 2-) or "sulfite" (SO3 2-)? Both were detected.';
    result.confidence = 0.5;
    return result;
  }

  if (normalized.includes('nitrate') && normalized.includes('nitrite')) {
    result.clarificationNeeded = 'Did you mean "nitrate" (NO3 -) or "nitrite" (NO2 -)? Both were detected.';
    result.confidence = 0.5;
    return result;
  }

  // 4. Determine Query Type
  const isQuestionPhrase = /\b(why|what|how|explain|difference|define|when|which|describe|viva)\b/.test(normalized) || normalized.endsWith('?');
  const hasActionVerb = action !== 'unknown' && action !== 'help';
  const hasChemicals = result.chemicals.length > 0;

  if (hasActionVerb && !isQuestionPhrase) {
    result.queryType = 'action';
    result.confidence = hasChemicals ? 0.92 : 0.82;
  } else if (isQuestionPhrase) {
    result.queryType = 'question';
    result.confidence = 0.85;
  } else if (hasChemicals) {
    result.queryType = 'question';
    result.confidence = 0.8;
  } else {
    result.confidence = 0.3;
  }

  // 5. Guided preset shortcuts (only when phrased as a command, not a conceptual question)
  if (!isQuestionPhrase) {
    const shortcuts: { patterns: string[]; chemicals: string[]; action?: ParseResult['action']; excess?: boolean }[] = [
      { patterns: ['test for lead', 'lead test', 'lead analysis'], chemicals: ['pb_no3_2', 'dil_hcl'] },
      { patterns: ['test for copper', 'copper test'], chemicals: ['cu_so4', 'nh4_oh'], excess: true },
      { patterns: ['test for iron', 'iron test', 'prussian blue test'], chemicals: ['fe_cl3', 'k4_fe_cn_6'] },
      { patterns: ['lake test', 'test for aluminum', 'test for aluminium', 'aluminum test'], chemicals: ['al_cl3', 'blue_litmus', 'nh4_oh'] },
      { patterns: ['test for nickel', 'nickel test', 'dmg test'], chemicals: ['ni_so4', 'nh4_oh', 'dmg_reagent'] },
      { patterns: ['test for ammonium', 'ammonium test', 'nessler test'], chemicals: ['nh4_cl', 'nessler_reagent'] },
      { patterns: ['test for chloride', 'chloride test'], chemicals: ['na_cl', 'ag_no3_aq'] },
      { patterns: ['test for carbonate', 'carbonate test'], chemicals: ['na2_co3', 'dil_hcl'] },
      { patterns: ['brown ring test', 'run brown ring', 'test for nitrate', 'nitrate test'], chemicals: ['k_no3', 'fe_so4_aq', 'conc_h2so4'] },
      { patterns: ['biuret test', 'test for protein', 'protein test'], chemicals: ['egg_albumin', 'na_oh', 'cu_so4'] },
      { patterns: ['fehling test', 'fehlings test', 'test for glucose', 'reducing sugar test'], chemicals: ['glucose_sol', 'cu_so4', 'na_oh'] },
      { patterns: ['test for phenol', 'phenol test'], chemicals: ['phenol_pure', 'fe_cl3'] },
      { patterns: ['start titration', 'setup titration', 'kmno4 titration'], action: 'titrate', chemicals: ['fe_so4_aq', 'dil_h2so4'] }
    ];

    for (const shortcut of shortcuts) {
      if (shortcut.patterns.some(p => normalized.includes(p))) {
        result.action = shortcut.action ?? 'add';
        result.chemicals = shortcut.chemicals;
        result.queryType = 'action';
        result.confidence = 0.95;
        if (shortcut.excess) result.excess = true;
        break;
      }
    }
  }

  return result;
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}
