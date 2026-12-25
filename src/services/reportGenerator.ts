import { CHEMICAL_DATABASE } from './chemicalDb';
import type { ReactionOutcome } from './reactionEngine';

export interface LabReportData {
  studentName?: string;
  rollNumber?: string;
  aim: string;
  materials: string[];
  theory: string;
  procedure: string[];
  observations: { step: string; observation: string; inference: string }[];
  equations: string[];
  result: string;
  precautions: string[];
}

const COLOR_NAME_MAP: Record<string, string> = {
  '#ffffff': 'white',
  '#f8fafc': 'milky white',
  '#f3f4f6': 'white',
  '#e5e7eb': 'dirty white',
  '#cbd5e1': 'bluish-white',
  '#fef08a': 'pale yellow',
  '#facc15': 'bright yellow',
  '#eab308': 'yellow',
  '#f59e0b': 'yellow-orange',
  '#60a5fa': 'pale blue',
  '#2563eb': 'deep blue',
  '#1e3a8a': 'Prussian / deep blue',
  '#1e1b4b': 'blue-black',
  '#4c1d95': 'deep violet',
  '#7c3aed': 'violet',
  '#ec4899': 'pink',
  '#86198f': 'deep purple',
  '#a21caf': 'purple-pink',
  '#ef4444': 'red',
  '#e11d48': 'cherry-red',
  '#dc2626': 'brick-red',
  '#991b1b': 'reddish-brown',
  '#7f1d1d': 'blood-red',
  '#7c2d12': 'reddish-brown',
  '#78350f': 'chocolate-brown',
  '#a7f3d0': 'pale green',
  '#1f2937': 'black',
  '#111827': 'black'
};

export function describeColor(cssColor: string): string {
  if (!cssColor) return 'colorless';
  const normalized = cssColor.trim().toLowerCase();
  if (COLOR_NAME_MAP[normalized]) return COLOR_NAME_MAP[normalized];
  if (normalized.includes('rgba(244, 114, 182')) return 'pale pink';
  if (normalized.includes('rgba(241, 245, 249')) return 'milky white';
  if (normalized.includes('rgba(255, 255, 255')) return 'colorless';
  if (normalized.includes('rgba')) return 'tinted';
  return normalized;
}

const ORGANIC_GROUP_LABELS: Record<string, string> = {
  protein: 'Protein (Peptide linkage)',
  reducing_sugar: 'Reducing Sugar (Carbohydrate)',
  phenol: 'Phenolic -OH group',
  amide: 'Amide group (-CONH2)'
};

export function generateReportStructure(
  actionLogs: string[],
  observedStates: ReactionOutcome[],
  finalOutcome?: ReactionOutcome
): LabReportData {
  const data: LabReportData = {
    aim: 'To perform systematic qualitative/quantitative analysis on the given chemical system.',
    materials: ['Test Tubes', 'Beakers', 'Test tube holder', 'Bunsen burner', 'Stirring rod', 'Distilled water'],
    theory: 'Qualitative analysis involves identifying the constituent ions or functional groups present in a substance. In redox titrations, the concentration of an unknown reducing agent is determined by reacting it with a standard solution of an oxidizing agent (like KMnO4) in acidic medium, using the self-indicating properties of permanganate ions.',
    procedure: [],
    observations: [],
    equations: [],
    result: 'The analysis was successfully conducted.',
    precautions: [
      'Handle all acids and bases with extreme caution.',
      'Use test tube holders while heating substances.',
      'Do not inhale evolved gases directly.'
    ]
  };

  // Build procedure from action logs
  actionLogs.forEach((log, index) => {
    data.procedure.push(`${index + 1}. ${log}`);
  });

  // Extract chemicals mentioned in logs
  const chemicalsAdded: string[] = [];
  actionLogs.forEach(log => {
    for (const [id, chem] of Object.entries(CHEMICAL_DATABASE)) {
      if (log.toLowerCase().includes(chem.name.toLowerCase()) || log.toLowerCase().includes(chem.formula.toLowerCase())) {
        chemicalsAdded.push(id);
      }
    }
  });
  const uniqueChems = Array.from(new Set(chemicalsAdded));
  
  // Add chemicals to materials
  uniqueChems.forEach(cid => {
    const chem = CHEMICAL_DATABASE[cid];
    if (chem && !data.materials.includes(chem.name)) {
      data.materials.push(`${chem.name} [${chem.formula}]`);
    }
  });

  // Build observations table
  observedStates.forEach((state, index) => {
    if (state?.inference && state.inference !== 'No reaction observed.') {
      const pptColor = describeColor(state.precipitate.color);
      const solColor = describeColor(state.color);
      data.observations.push({
        step: actionLogs[index] || `Step ${index + 1}`,
        observation: state.precipitate.present
          ? `Formed a ${pptColor} ${state.precipitate.type} precipitate.${state.gas.present ? ` Evolved ${state.gas.name} gas.` : ''}`
          : state.gas.present
            ? `Evolved ${state.gas.name} gas (smell: ${state.gas.smell || 'none'}).`
            : `Solution turned ${solColor}.`,
        inference: state.inference
      });

      if (state.balancedEquation && !data.equations.includes(state.balancedEquation)) {
        data.equations.push(state.balancedEquation);
      }
    }
  });

  // Tailor based on final outcomes
  if (finalOutcome) {
    if (finalOutcome.identifiedIon) {
      const ionId = finalOutcome.identifiedIon;
      const organicLabel = ORGANIC_GROUP_LABELS[ionId];
      if (organicLabel) {
        data.aim = `Organic Functional Group / Biomolecule Analysis: To test for the presence of ${organicLabel}.`;
        data.result = `Positive confirmatory test obtained for ${organicLabel}.`;
        data.theory = `Qualitative organic tests identify characteristic functional groups or biomolecules via selective complexation, redox, or nitration reactions that yield distinct color changes or precipitates.`;
      } else {
        data.aim = `Qualitative Analysis: To identify the presence of Cation/Anion (${ionId}) in the given inorganic sample.`;
        data.result = `The given inorganic sample confirmed the presence of ion: ${ionId}.`;
        data.theory = `Qualitative analysis relies on precipitation, gas evolution, or color-changing complexes. A group reagent is added systematically to isolate specific ions based on their solubility products (Ksp).`;
      }
    }
    
    if (finalOutcome.balancedEquation.includes('KMnO4')) {
      data.aim = `Redox Titration: Volumetric analysis of Potassium Permanganate (KMnO4) against Mohr's Salt / Oxalic Acid.`;
      data.result = `The redox titration was successfully completed. The endpoint was observed at the permanent appearance of a pale pink color.`;
      data.theory = `Potassium permanganate acts as a strong oxidizing agent in the presence of dilute sulfuric acid. In this acidic medium, KMnO4 (purple) is reduced to MnSO4 (colorless). The endpoint is identified without external indicators since the first excess drop of KMnO4 turns the solution permanent pale pink.`;
      data.precautions.push('Never use hydrochloric acid or nitric acid to acidify KMnO4, as they interfere with the titration.');
      data.precautions.push('If using oxalic acid, ensure the solution temperature is maintained around 60°C during the titration.');
    }
  }

  return data;
}

function sanitizePdfText(text: string): string {
  return text
    .replace(/↓/g, ' (ppt)')
    .replace(/↑/g, ' (gas)')
    .replace(/·/g, '.')
    .replace(/[–—]/g, '-')
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/⁺/g, '+')
    .replace(/⁻/g, '-')
    .replace(/₄/g, '4')
    .replace(/₃/g, '3')
    .replace(/₂/g, '2');
}

export async function exportReportToPdf(report: LabReportData, filename = 'chemistry_lab_report.pdf') {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  
  const ensureSpace = (needed: number) => {
    if (y + needed > 278) {
      doc.addPage();
      y = 20;
    }
  };

  doc.setFont('Helvetica', 'normal');
  
  // Header banner
  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, 210, 35, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('CLASS XII VIRTUAL CHEMISTRY LAB', 15, 19);
  doc.setFontSize(10);
  doc.text('Automated Laboratory Record Sheet (CBSE/ISC Syllabus)', 15, 27);
  
  // Document Body
  doc.setTextColor(30, 41, 59);
  let y = 44;

  // Optional student metadata line
  const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const metaParts = [`Date: ${dateStr}`];
  if (report.studentName?.trim()) metaParts.unshift(`Student: ${sanitizePdfText(report.studentName.trim())}`);
  if (report.rollNumber?.trim()) metaParts.splice(report.studentName?.trim() ? 1 : 0, 0, `Roll No: ${sanitizePdfText(report.rollNumber.trim())}`);
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(metaParts.join('   |   '), 15, y);
  doc.setTextColor(30, 41, 59);
  y += 9;

  // 1. AIM
  doc.setFontSize(12);
  doc.setFont('Helvetica', 'bold');
  doc.text('AIM:', 15, y);
  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(11);
  const splitAim = doc.splitTextToSize(sanitizePdfText(report.aim), 180);
  doc.text(splitAim, 15, y);
  y += splitAim.length * 6 + 4;

  // 2. MATERIALS REQUIRED
  ensureSpace(16);
  doc.setFontSize(12);
  doc.setFont('Helvetica', 'bold');
  doc.text('MATERIALS & REAGENTS REQUIRED:', 15, y);
  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(11);
  const materialsText = sanitizePdfText(report.materials.join(', '));
  const splitMaterials = doc.splitTextToSize(materialsText, 180);
  doc.text(splitMaterials, 15, y);
  y += splitMaterials.length * 6 + 4;

  // 3. THEORY
  ensureSpace(18);
  doc.setFontSize(12);
  doc.setFont('Helvetica', 'bold');
  doc.text('CHEMICAL THEORY:', 15, y);
  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(10.5);
  const splitTheory = doc.splitTextToSize(sanitizePdfText(report.theory), 180);
  doc.text(splitTheory, 15, y);
  y += splitTheory.length * 5.5 + 4;

  // 4. PROCEDURE
  ensureSpace(18);
  doc.setFontSize(12);
  doc.setFont('Helvetica', 'bold');
  doc.text('PROCEDURE PERFORMED:', 15, y);
  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(10.5);
  report.procedure.forEach(step => {
    const splitStep = doc.splitTextToSize(sanitizePdfText(step), 180);
    ensureSpace(splitStep.length * 5.5 + 2);
    doc.text(splitStep, 15, y);
    y += splitStep.length * 5.5;
  });
  y += 4;

  // 5. OBSERVATIONS
  ensureSpace(26);
  doc.setFontSize(12);
  doc.setFont('Helvetica', 'bold');
  doc.text('OBSERVATIONS TABLE:', 15, y);
  y += 6;
  
  doc.setFontSize(10);
  doc.setFillColor(226, 232, 240);
  doc.rect(15, y, 180, 8, 'F');
  doc.text('Experiment / Step', 17, y + 5.5);
  doc.text('Observation', 75, y + 5.5);
  doc.text('Inference', 140, y + 5.5);
  y += 8;

  doc.setFont('Helvetica', 'normal');
  report.observations.forEach(obs => {
    const stepText = doc.splitTextToSize(sanitizePdfText(obs.step), 55);
    const obsText = doc.splitTextToSize(sanitizePdfText(obs.observation), 60);
    const infText = doc.splitTextToSize(sanitizePdfText(obs.inference), 55);
    const rowHeight = Math.max(stepText.length, obsText.length, infText.length) * 5 + 4;

    ensureSpace(rowHeight + 2);
    doc.rect(15, y, 180, rowHeight);
    doc.text(stepText, 17, y + 4.5);
    doc.text(obsText, 77, y + 4.5);
    doc.text(infText, 142, y + 4.5);
    y += rowHeight;
  });
  y += 6;

  // 6. CHEMICAL EQUATIONS
  if (report.equations.length > 0) {
    ensureSpace(18);
    doc.setFontSize(12);
    doc.setFont('Helvetica', 'bold');
    doc.text('BALANCED CHEMICAL EQUATIONS:', 15, y);
    y += 6;
    doc.setFont('Courier', 'normal');
    doc.setFontSize(9.5);
    report.equations.forEach(eq => {
      const splitEq = doc.splitTextToSize(sanitizePdfText(eq), 180);
      ensureSpace(splitEq.length * 5.5 + 2);
      doc.text(splitEq, 15, y);
      y += splitEq.length * 5.5;
    });
    y += 4;
  }

  // 7. RESULT
  ensureSpace(18);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('RESULT:', 15, y);
  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(11);
  const splitResult = doc.splitTextToSize(sanitizePdfText(report.result), 180);
  doc.text(splitResult, 15, y);
  y += splitResult.length * 6 + 4;

  // 8. PRECAUTIONS
  ensureSpace(18);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('SAFETY PRECAUTIONS:', 15, y);
  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(10.5);
  report.precautions.forEach(prec => {
    const splitPrec = doc.splitTextToSize(sanitizePdfText(`- ${prec}`), 180);
    ensureSpace(splitPrec.length * 5.5 + 2);
    doc.text(splitPrec, 15, y);
    y += splitPrec.length * 5.5;
  });

  // Footer page numbering
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Page ${i} of ${pageCount}`, 100, 287);
    doc.text('Class 12 AI Virtual Lab Report - Grounded in syllabus practical standards.', 15, 287);
  }

  doc.save(filename);
}
