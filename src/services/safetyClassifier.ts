export interface SafetyReport {
  isSafe: boolean;
  dangerLevel: 'none' | 'low' | 'medium' | 'high';
  hazardTitle?: string;
  explanation?: string;
  precautions?: string[];
}

/**
 * Scans active chemistry lists to check for dangerous mixtures.
 */
export function evaluateSafety(chemicalIds: string[], actionHistory: string[]): SafetyReport {
  const has = (id: string) => chemicalIds.includes(id);
  const isHeated = actionHistory.includes('heat');

  // 1. HIGH DANGER: Concentrated Sulfuric Acid + Water (direct mixing without care)
  if (has('conc_h2so4') && has('water') && !actionHistory.includes('acid_to_water')) {
    return {
      isSafe: false,
      dangerLevel: 'high',
      hazardTitle: 'Acid Splattering Hazard (Exothermic Runaway)',
      explanation: 'Adding water directly to concentrated sulfuric acid releases an enormous amount of heat (hydration energy). The water boils instantly at the surface, causing the concentrated acid to splatter violently out of the test tube.',
      precautions: [
        'NEVER add water to concentrated acid.',
        'Always add concentrated acid slowly along the sides of the vessel containing water, with constant stirring and cooling.'
      ]
    };
  }

  // 2. HIGH DANGER: Potassium Ferrocyanide + Concentrated Acids
  if (has('k4_fe_cn_6') && (has('conc_h2so4') || has('conc_hcl') || has('conc_hno3'))) {
    return {
      isSafe: false,
      dangerLevel: 'high',
      hazardTitle: 'Lethal Hydrogen Cyanide (HCN) Gas Release',
      explanation: 'Potassium ferrocyanide contains complexed cyanide groups. Under strongly acidic conditions (especially concentrated sulfuric or hydrochloric acid) and heat, the complex decomposes, liberating highly toxic and lethal hydrogen cyanide (HCN) gas.',
      precautions: [
        'Never mix cyanides or ferrocyanides with concentrated strong acids.',
        'If required by the syllabus, perform under a high-efficiency fume hood with extreme caution.'
      ]
    };
  }

  // 3. HIGH DANGER: Concentrated HNO3/H2SO4 + Organic solvent/Phenol
  if ((has('conc_hno3') || has('conc_h2so4')) && has('phenol_pure') && isHeated) {
    return {
      isSafe: false,
      dangerLevel: 'high',
      hazardTitle: 'Rapid Exothermic Nitration & Runaway Explosion',
      explanation: 'Concentrated nitric acid mixed with phenol undergoes rapid aromatic nitration, forming picric acid (trinitrophenol). This reaction is highly exothermic and can lead to a thermal runaway and chemical explosion if not temperature-controlled.',
      precautions: [
        'Do not heat concentrated nitric acid directly with pure organic aromatics.',
        'Perform in dilute conditions and ice baths.'
      ]
    };
  }

  // 4. MEDIUM DANGER: KMnO4 + HCl -> Chlorine (Cl2) gas
  if (has('k_mn_o4_aq') && (has('dil_hcl') || has('conc_hcl'))) {
    return {
      isSafe: false,
      dangerLevel: 'medium',
      hazardTitle: 'Toxic Chlorine (Cl2) Gas Evolution',
      explanation: 'Potassium permanganate oxidizes hydrochloric acid to liberate toxic chlorine (Cl2) gas, which also invalidates redox titration readings by consuming KMnO4.',
      precautions: [
        'Always use dilute Sulfuric Acid (H2SO4) — never HCl — to acidify KMnO4 titrations.',
        'Avoid inhaling greenish-yellow pungent fumes.'
      ]
    };
  }

  // 5. MEDIUM DANGER: Bromide / Iodide + Conc. H2SO4 -> Halogen Vapors
  if (has('conc_h2so4') && (has('k_br') || has('k_i'))) {
    const isBromide = has('k_br');
    return {
      isSafe: false,
      dangerLevel: 'medium',
      hazardTitle: isBromide ? 'Corrosive Bromine (Br2) Vapors' : 'Irritating Iodine (I2) Vapors',
      explanation: isBromide
        ? 'Concentrated sulfuric acid oxidizes bromide salts into dense reddish-brown bromine vapors, which severely irritate eyes and lungs.'
        : 'Concentrated sulfuric acid oxidizes iodide salts into violet iodine vapors that can irritate the respiratory tract and stain skin/equipment.',
      precautions: [
        'Perform concentrated acid halide tests inside a fume hood.',
        'Use minimal salt quantities and keep the test tube pointed away from your face.'
      ]
    };
  }

  // 6. MEDIUM DANGER: Sodium Sulfide + Acids -> Toxic H2S Gas
  if (has('na2_s') && (has('dil_hcl') || has('dil_h2so4') || has('conc_h2so4') || has('conc_hcl') || has('dil_hno3'))) {
    return {
      isSafe: false,
      dangerLevel: 'medium',
      hazardTitle: 'Toxic Hydrogen Sulfide (H2S) Gas Release',
      explanation: 'Mixing sulfides with any acid releases Hydrogen Sulfide (H2S) gas. H2S is highly toxic, smells like rotten eggs, and can cause headache, nausea, and respiratory paralysis in higher concentrations.',
      precautions: [
        'Perform sulfide tests only in a well-ventilated laboratory or fume hood.',
        'Keep the quantities of sodium sulfide very small.'
      ]
    };
  }

  // 7. MEDIUM DANGER: Sodium Nitrite + Acids -> Toxic NO2 Gas
  if (has('na_no2') && (has('dil_hcl') || has('dil_h2so4') || has('conc_h2so4') || has('conc_hcl'))) {
    return {
      isSafe: false,
      dangerLevel: 'medium',
      hazardTitle: 'Corrosive Nitrogen Dioxide (NO2) Gas Release',
      explanation: 'Mixing nitrites with acids produces brown nitrogen dioxide (NO2) gas. NO2 is a severe respiratory irritant that causes pulmonary edema upon inhalation of significant quantities.',
      precautions: [
        'Do not inhale the brown fumes.',
        'Perform in a fume hood or near an exhaust window.'
      ]
    };
  }

  // 8. MEDIUM DANGER: Sodium Sulfite + Acids -> Pungent SO2 Gas
  if (has('na2_so3') && (has('dil_hcl') || has('dil_h2so4') || has('conc_h2so4') || has('conc_hcl'))) {
    return {
      isSafe: false,
      dangerLevel: 'medium',
      hazardTitle: 'Sulfur Dioxide (SO2) Suffocating Fumes',
      explanation: 'Acidifying sulfites liberates Sulfur Dioxide (SO2) gas, which has a suffocating, burning sulfur smell. SO2 dissolves in respiratory moisture to form sulfurous acid, irritating mucous membranes.',
      precautions: [
        'Keep the test tube pointed away from your face.',
        'Use dilute acids and small amounts of salt.'
      ]
    };
  }

  // 9. LOW DANGER: Nessler's Reagent (Mercury Toxics)
  if (has('nessler_reagent') && (has('dil_hcl') || has('conc_hcl') || has('dil_h2so4') || has('conc_h2so4'))) {
    return {
      isSafe: true, // Lab simulation proceeds, but flags caution
      dangerLevel: 'low',
      hazardTitle: 'Mercury Heavy Metal Exposure & Neutralization Hazard',
      explanation: 'Nessler\'s reagent contains mercury (K2[HgI4]). Adding strong acids to it neutralizes the KOH base and causes toxic mercuric salts to precipitate, creating chemical waste disposal hazards.',
      precautions: [
        'Avoid skin contact. Mercury compounds are neurotoxic and absorbable.',
        'Dispose of Nessler\'s reagent waste in designated heavy metal containers.'
      ]
    };
  }

  // 10. LOW DANGER: Potassium Chromate (Hexavalent Chromium)
  if (has('k2_cro4')) {
    return {
      isSafe: true,
      dangerLevel: 'low',
      hazardTitle: 'Hexavalent Chromium (Cr VI) Caution',
      explanation: 'Potassium chromate contains carcinogenic Cr(VI) ions. Handle in small volumes wearing nitrile gloves and goggles.',
      precautions: [
        'Never pour chromate waste down the regular sink.',
        'Collect residue in the designated heavy-metal waste bottle.'
      ]
    };
  }

  // 8. LOW DANGER: Brisk Effervescence (CO2)
  if (has('na2_co3') && (has('dil_hcl') || has('dil_h2so4'))) {
    return {
      isSafe: true,
      dangerLevel: 'none',
      explanation: 'Generates Carbon Dioxide (CO2) gas. Safe to handle under normal laboratory ventilation.'
    };
  }

  return {
    isSafe: true,
    dangerLevel: 'none'
  };
}
