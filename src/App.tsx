import React, { useState, useEffect, useRef } from 'react';
import { ChemicalShelf } from './components/ChemicalShelf';
import { VesselRenderer } from './components/VesselRenderer';
import { ApparatusControls } from './components/ApparatusControls';
import { AiAssistant } from './components/AiAssistant';
import { QuizPanel } from './components/QuizPanel';
import { LabReportPanel } from './components/LabReportPanel';
import { SafetyOverlay } from './components/SafetyOverlay';

import { CHEMICAL_DATABASE } from './services/chemicalDb';
import { evaluateReaction } from './services/reactionEngine';
import type { ReactionOutcome } from './services/reactionEngine';
import { evaluateSafety } from './services/safetyClassifier';
import type { SafetyReport } from './services/safetyClassifier';
import { loadSavedMastery, saveMastery } from './services/quizService';
import type { StudentMastery } from './services/quizService';
import type { ParseResult } from './services/nlpParser';

import { FlaskConical, HelpCircle, FileText } from 'lucide-react';
import confetti from 'canvas-confetti';

export const App: React.FC = () => {
  // Vessel State
  const [vesselType, setVesselType] = useState<'test_tube' | 'beaker' | 'burette'>('test_tube');
  const [vesselChemicals, setVesselChemicals] = useState<string[]>([]);
  const [vesselTemperature, setVesselTemperature] = useState<number>(25); // Celsius
  const [actionHistory, setActionHistory] = useState<string[]>([]);
  const [fillLevel, setFillLevel] = useState<number>(0); // 0 to 100

  // Actions Toggle
  const [isHeating, setIsHeating] = useState(false);
  const [isStirring, setIsStirring] = useState(false);
  const [useExcess, setUseExcess] = useState(false);
  
  // Pour animation
  const [isPouring, setIsPouring] = useState(false);
  const [pouringColor, setPouringColor] = useState<string>('');

  // Selected chemical on shelf
  const [selectedChemicalId, setSelectedChemicalId] = useState<string | null>(null);

  // Tab View for Side Drawer
  const [activeTab, setActiveTab] = useState<'chat' | 'quiz' | 'report'>('chat');

  // Logs & Observations
  const [actionLogs, setActionLogs] = useState<string[]>([]);
  const [observedStates, setObservedStates] = useState<ReactionOutcome[]>([]);

  // Safety overlay & pending action
  const [safetyReport, setSafetyReport] = useState<SafetyReport>({ isSafe: true, dangerLevel: 'none' });
  const [pendingAction, setPendingAction] = useState<{
    chemicals: string[];
    actions: string[];
    label: string;
    fillDelta: number;
    pourColor: string;
  } | null>(null);

  // Quiz student mastery (BKT, persisted in localStorage)
  const [mastery, setMastery] = useState<StudentMastery>(() => loadSavedMastery());

  const handleUpdateMastery = (next: StudentMastery) => {
    setMastery(next);
    saveMastery(next);
  };

  // Titration active dripping state
  const [isTitrating, setIsTitrating] = useState(false);
  const [titrationRate, setTitrationRate] = useState(2); // drops per sec
  const [titrateVolume, setTitrateVolume] = useState(0); // ml added from burette
  const titrationIntervalRef = useRef<number | null>(null);
  const pourTimeoutRef = useRef<number | null>(null);
  const lastCelebratedIonRef = useRef<string | undefined>(undefined);

  // Reaction outcome calculation
  const [reactionOutcome, setReactionOutcome] = useState<ReactionOutcome>(() => 
    evaluateReaction([], 25, [], 0)
  );

  // Run reaction engine whenever vessel state changes
  useEffect(() => {
    const outcome = evaluateReaction(vesselChemicals, vesselTemperature, actionHistory, titrateVolume);
    setReactionOutcome(outcome);
  }, [vesselChemicals, vesselTemperature, actionHistory, titrateVolume]);

  // Slowly heat or cool the vessel
  useEffect(() => {
    let timer: number;
    if (isHeating) {
      timer = window.setInterval(() => {
        setVesselTemperature(prev => Math.min(100, prev + 2.5));
      }, 200);
    } else {
      timer = window.setInterval(() => {
        setVesselTemperature(prev => Math.max(25, prev - 1.0));
      }, 500);
    }
    return () => clearInterval(timer);
  }, [isHeating]);

  // Handle Titration dripping loop
  const vesselChemicalsRef = useRef<string[]>(vesselChemicals);
  const vesselTempRef = useRef<number>(vesselTemperature);
  const actionHistoryRef = useRef<string[]>(actionHistory);
  useEffect(() => {
    vesselChemicalsRef.current = vesselChemicals;
  }, [vesselChemicals]);
  useEffect(() => {
    vesselTempRef.current = vesselTemperature;
  }, [vesselTemperature]);
  useEffect(() => {
    actionHistoryRef.current = actionHistory;
  }, [actionHistory]);

  useEffect(() => {
    if (isTitrating) {
      const intervalMs = 1000 / titrationRate;
      titrationIntervalRef.current = window.setInterval(() => {
        setTitrateVolume(prev => {
          if (prev >= 25) {
            setIsTitrating(false);
            return 25;
          }

          const nextVol = Math.min(25, Number((prev + 0.2).toFixed(1)));
          const currentChems = vesselChemicalsRef.current;
          const nextChems = currentChems.includes('k_mn_o4_aq')
            ? currentChems
            : [...currentChems, 'k_mn_o4_aq'];

          const safety = evaluateSafety(nextChems, [...actionHistoryRef.current, 'add']);
          if (!safety.isSafe) {
            setIsTitrating(false);
            setSafetyReport(safety);
            return prev;
          }

          if (!currentChems.includes('k_mn_o4_aq')) {
            setVesselChemicals(nextChems);
          }

          setFillLevel(f => Math.min(95, f + 0.35));

          const crossedEndpoint = prev < 10 && nextVol >= 10;
          const crossedFiveMl = Math.floor(nextVol / 5) > Math.floor(prev / 5);

          if (crossedEndpoint) {
            logAction(
              `Titration Endpoint: Permanent pale pink tint at ${nextVol.toFixed(1)} mL of KMnO4.`,
              nextChems,
              vesselTempRef.current,
              actionHistoryRef.current,
              nextVol
            );
          } else if (crossedFiveMl) {
            logAction(
              `Titrated: Added ${nextVol.toFixed(1)} mL of Potassium Permanganate (KMnO4) from burette.`,
              nextChems,
              vesselTempRef.current,
              actionHistoryRef.current,
              nextVol
            );
          }

          if (nextVol >= 25) {
            setIsTitrating(false);
          }

          return nextVol;
        });
      }, intervalMs);
    } else if (titrationIntervalRef.current) {
      clearInterval(titrationIntervalRef.current);
      titrationIntervalRef.current = null;
    }

    return () => {
      if (titrationIntervalRef.current) {
        clearInterval(titrationIntervalRef.current);
        titrationIntervalRef.current = null;
      }
    };
  }, [isTitrating, titrationRate]);

  const logAction = (
    msg: string,
    chems: string[] = vesselChemicals,
    temp: number = vesselTemperature,
    actions: string[] = actionHistory,
    vol: number = titrateVolume
  ) => {
    setActionLogs(prev => [...prev, msg]);
    const currentOutcome = evaluateReaction(chems, temp, actions, vol);
    setObservedStates(prev => [...prev, currentOutcome]);
  };

  const commitChemicalAddition = (
    prospectiveChemicals: string[],
    prospectiveActions: string[],
    label: string,
    fillDelta: number,
    pourColor: string
  ) => {
    const currentTemp = vesselTemperature;
    const currentVol = titrateVolume;

    setPouringColor(pourColor);
    setIsPouring(true);

    if (pourTimeoutRef.current) {
      clearTimeout(pourTimeoutRef.current);
    }

    pourTimeoutRef.current = window.setTimeout(() => {
      setIsPouring(false);
      setPouringColor('');
      setVesselChemicals(prospectiveChemicals);
      setActionHistory(prospectiveActions);
      setFillLevel(prev => Math.min(90, prev + fillDelta));

      logAction(label, prospectiveChemicals, currentTemp, prospectiveActions, currentVol);

      const finalResult = evaluateReaction(prospectiveChemicals, currentTemp, prospectiveActions, currentVol);
      if (finalResult.identifiedIon && finalResult.identifiedIon !== lastCelebratedIonRef.current) {
        lastCelebratedIonRef.current = finalResult.identifiedIon;
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }, 650);
  };

  const handleAddChemical = () => {
    if (!selectedChemicalId || isPouring) return;
    const chem = CHEMICAL_DATABASE[selectedChemicalId];
    if (!chem) return;

    // Safety check first
    const prospectiveChemicals = [...vesselChemicals, selectedChemicalId];
    const prospectiveActions = [...actionHistory, 'add'];
    if (useExcess && !prospectiveActions.includes('excess_reagent')) {
      prospectiveActions.push('excess_reagent');
    }

    const excessStr = useExcess ? ' in excess' : '';
    const label = `Added ${chem.name} [${chem.formula}]${excessStr} to the ${vesselType.replace('_', ' ')}.`;
    const fillDelta = chem.state === 'solid' ? 5 : 20;

    const safety = evaluateSafety(prospectiveChemicals, prospectiveActions);
    if (!safety.isSafe) {
      setPendingAction({
        chemicals: prospectiveChemicals,
        actions: prospectiveActions,
        label,
        fillDelta,
        pourColor: chem.color
      });
      setSafetyReport(safety);
      return;
    }

    commitChemicalAddition(prospectiveChemicals, prospectiveActions, label, fillDelta, chem.color);
  };

  const handleHeatToggle = () => {
    const nextHeating = !isHeating;
    setIsHeating(nextHeating);
    
    if (nextHeating) {
      const nextActions = actionHistory.includes('heat') ? actionHistory : [...actionHistory, 'heat'];
      setActionHistory(nextActions);
      logAction('Heated the vessel using Bunsen burner.', vesselChemicals, Math.max(vesselTemperature, 60), nextActions, titrateVolume);
    } else {
      logAction('Extinguished Bunsen burner.', vesselChemicals, vesselTemperature, actionHistory, titrateVolume);
    }
  };

  const handleStir = () => {
    if (fillLevel === 0) return;
    setIsStirring(true);
    const nextActions = actionHistory.includes('stir') ? actionHistory : [...actionHistory, 'stir'];
    setActionHistory(nextActions);
    logAction('Stirred the mixture with glass rod.', vesselChemicals, vesselTemperature, nextActions, titrateVolume);

    setTimeout(() => {
      setIsStirring(false);
    }, 3000);
  };

  const handleFilter = () => {
    if (fillLevel === 0) return;
    
    const nextActions = actionHistory.includes('filter') ? actionHistory : [...actionHistory, 'filter'];
    setActionHistory(nextActions);
    
    if (reactionOutcome.precipitate.present) {
      setFillLevel(15); 
      logAction('Filtered the mixture: Collected the precipitate residue.', vesselChemicals, vesselTemperature, nextActions, titrateVolume);
    } else {
      setFillLevel(0);
      setVesselChemicals([]);
      logAction('Filtered the mixture: No precipitate retained on filter paper.', [], vesselTemperature, nextActions, 0);
    }
  };

  const clearVesselState = () => {
    if (pourTimeoutRef.current) {
      clearTimeout(pourTimeoutRef.current);
      pourTimeoutRef.current = null;
    }
    setVesselChemicals([]);
    setVesselTemperature(25);
    setActionHistory([]);
    setFillLevel(0);
    setIsHeating(false);
    setIsStirring(false);
    setIsPouring(false);
    setPouringColor('');
    setUseExcess(false);
    setIsTitrating(false);
    setTitrateVolume(0);
    lastCelebratedIonRef.current = undefined;
    setPendingAction(null);
    setSafetyReport({ isSafe: true, dangerLevel: 'none' });
  };

  const handleReset = () => {
    clearVesselState();
    logAction('Cleaned and washed the glassware.', [], 25, [], 0);
  };

  const handlePresetLoad = (presetName: string, chemicals: string[], type: 'test_tube' | 'beaker' | 'burette', fill: number, actions: string[] = []) => {
    clearVesselState();
    setVesselType(type);
    setVesselChemicals(chemicals);
    setFillLevel(fill);
    setActionHistory(actions);
    logAction(`Loaded Experiment Preset: ${presetName}.`, chemicals, 25, actions, 0);
  };

  const handleAssistantCommand = (cmd: ParseResult): string => {
    if (cmd.action === 'clear') {
      handleReset();
      return 'Cleaned and washed the active vessel.';
    }
    if (cmd.action === 'heat') {
      if (!isHeating) handleHeatToggle();
      return 'Bunsen burner ignited — heating the active vessel.';
    }
    if (cmd.action === 'stir') {
      if (fillLevel === 0) return 'The vessel is empty. Add a reagent before stirring.';
      handleStir();
      return 'Stirred the mixture with a glass rod.';
    }
    if (cmd.action === 'filter') {
      if (fillLevel === 0) return 'The vessel is empty. Nothing to filter.';
      handleFilter();
      return reactionOutcome.precipitate.present
        ? 'Filtered the mixture and retained the precipitate residue.'
        : 'Filtered the mixture — no precipitate retained.';
    }
    if (cmd.action === 'titrate') {
      const setupChems = cmd.chemicals.length > 0 ? cmd.chemicals : ['fe_so4_aq', 'dil_h2so4'];
      clearVesselState();
      setVesselType('beaker');
      setVesselChemicals(setupChems);
      setFillLevel(30);
      logAction('Configured redox titration setup via AI assistant.', setupChems, 25, [], 0);
      setIsTitrating(true);
      return 'Loaded the titration beaker and opened the KMnO4 stopcock. Watch for the faint permanent pale pink endpoint!';
    }
    if (cmd.action === 'add' && cmd.chemicals.length > 0) {
      const mergedChems = Array.from(new Set([...vesselChemicals, ...cmd.chemicals]));
      const nextActions = [...actionHistory, 'add'];
      if (cmd.excess && !nextActions.includes('excess_reagent')) {
        nextActions.push('excess_reagent');
      }
      const names = cmd.chemicals.map(id => CHEMICAL_DATABASE[id]?.name || id).join(', ');
      const label = `AI Bench Command: Added ${names}${cmd.excess ? ' (in excess)' : ''}.`;
      const fillDelta = Math.min(60, cmd.chemicals.length * 18);

      const safety = evaluateSafety(mergedChems, nextActions);
      if (!safety.isSafe) {
        setPendingAction({
          chemicals: mergedChems,
          actions: nextActions,
          label,
          fillDelta,
          pourColor: CHEMICAL_DATABASE[cmd.chemicals[cmd.chemicals.length - 1]]?.color || '#ffffff'
        });
        setSafetyReport(safety);
        return `Safety pause: ${safety.hazardTitle || 'Hazardous combination detected'}. Review the safety dialog before proceeding.`;
      }

      setVesselChemicals(mergedChems);
      setActionHistory(nextActions);
      setFillLevel(prev => Math.min(90, prev + fillDelta));
      logAction(label, mergedChems, vesselTemperature, nextActions, titrateVolume);
      const outcome = evaluateReaction(mergedChems, vesselTemperature, nextActions, titrateVolume);
      if (outcome.identifiedIon && outcome.identifiedIon !== lastCelebratedIonRef.current) {
        lastCelebratedIonRef.current = outcome.identifiedIon;
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      }
      return `${label} Observation: ${outcome.inference}`;
    }
    return 'Command recognized, but no matching reagent was specified.';
  };

  return (
    <div className="app-container">
      {/* 1. LEFT PANEL: Chemical shelf */}
      <ChemicalShelf
        onSelectChemical={setSelectedChemicalId}
        selectedChemicalId={selectedChemicalId}
      />

      {/* 2. CENTER PANEL: Simulation lab bench */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          borderRight: '1px solid var(--glass-border)',
          overflow: 'hidden',
          padding: '20px',
          background: 'rgba(5, 7, 18, 0.2)'
        }}
      >
        {/* Lab Header Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(135deg, var(--primary), var(--secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px var(--primary-glow)' }}>
              <FlaskConical size={18} color="#ffffff" />
            </div>
            <div>
              <h1 style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', letterSpacing: '0.2px', lineHeight: 1.2 }}>
                ChemLab AI — Class XII Virtual Bench
              </h1>
              <span style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                CBSE / ISC Practical Simulator · RAG Tutor · Adaptive Viva
              </span>
            </div>
          </div>
          <span style={{ fontSize: '10.5px', padding: '4px 10px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--safe)', fontWeight: 600 }}>
            {vesselChemicals.length === 0 ? 'Vessel Ready' : `${Array.from(new Set(vesselChemicals)).length} Reagents Active`}
          </span>
        </div>

        {/* Preset Experiments Bar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
          <span style={{ fontSize: '10.5px', fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Class 12 Syllabus Demo Presets:
          </span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { label: 'Pb²⁺ (Lead)', name: 'Lead Cation Test', chems: ['pb_no3_2'], vessel: 'test_tube' as const, fill: 20, actions: [] },
              { label: 'Cu²⁺ (Copper)', name: 'Copper Cation Test', chems: ['cu_so4'], vessel: 'test_tube' as const, fill: 20, actions: [] },
              { label: 'Ni²⁺ DMG', name: 'Nickel DMG Test', chems: ['ni_so4', 'nh4_oh'], vessel: 'test_tube' as const, fill: 40, actions: [] },
              { label: 'Al³⁺ Lake', name: 'Aluminum Lake Test', chems: ['al_cl3', 'blue_litmus'], vessel: 'test_tube' as const, fill: 40, actions: [] },
              { label: 'NO₃⁻ Brown Ring', name: 'Brown Ring Test', chems: ['k_no3', 'fe_so4_aq'], vessel: 'test_tube' as const, fill: 40, actions: [] },
              { label: 'KMnO₄ / Mohr', name: 'KMnO₄ vs Mohr\'s Salt Titration', chems: ['fe_so4_aq', 'dil_h2so4'], vessel: 'beaker' as const, fill: 30, actions: [] },
              { label: 'KMnO₄ / Oxalic', name: 'KMnO₄ vs Oxalic Acid Titration', chems: ['oxalic_acid', 'dil_h2so4'], vessel: 'beaker' as const, fill: 30, actions: [] },
              { label: 'Biuret Protein', name: 'Protein Biuret Test', chems: ['egg_albumin', 'na_oh'], vessel: 'test_tube' as const, fill: 35, actions: [] },
              { label: 'Fehling Sugar', name: 'Fehling\'s Reducing Sugar Test', chems: ['glucose_sol', 'cu_so4', 'na_oh'], vessel: 'test_tube' as const, fill: 50, actions: [] },
              { label: 'Phenol FeCl₃', name: 'Phenol Neutral FeCl₃ Test', chems: ['phenol_pure'], vessel: 'test_tube' as const, fill: 20, actions: [] }
            ].map(preset => (
              <button
                key={preset.label}
                onClick={() => handlePresetLoad(preset.name, preset.chems, preset.vessel, preset.fill, preset.actions)}
                className="preset-btn"
                style={{ fontSize: '11px', padding: '5px 10px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', color: '#cbd5e1', borderRadius: '999px' }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Vessel Container Selector */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '20px' }}>
          {(['test_tube', 'beaker', 'burette'] as const).map(vt => (
            <button
              key={vt}
              onClick={() => setVesselType(vt)}
              style={{
                fontSize: '12px',
                padding: '6px 14px',
                background: vesselType === vt ? 'rgba(99,102,241,0.15)' : 'transparent',
                borderColor: vesselType === vt ? 'var(--primary)' : 'var(--glass-border)',
                borderWidth: '1px',
                color: vesselType === vt ? 'var(--primary)' : '#94a3b8',
                textTransform: 'capitalize'
              }}
            >
              {vt.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Active Simulation Display */}
        <div
          style={{
            flex: 1,
            position: 'relative',
            background: 'radial-gradient(circle at center, rgba(15, 23, 42, 0.4) 0%, rgba(5, 7, 18, 0.7) 100%)',
            border: '1px solid var(--glass-border)',
            borderRadius: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px',
            boxShadow: 'inset 0 0 40px rgba(0,0,0,0.6)',
            marginBottom: '20px'
          }}
        >
          {/* Glassware slots */}
          <div style={{ width: '160px', height: '300px', position: 'relative' }}>
            <VesselRenderer
              type={vesselType}
              outcome={reactionOutcome}
              temperature={vesselTemperature}
              isHeating={isHeating}
              isStirring={isStirring}
              fillLevel={fillLevel}
              isPouring={isPouring}
              pouringColor={pouringColor}
            />
          </div>

          {/* Active vessel contents chips */}
          {vesselChemicals.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                right: '12px',
                display: 'flex',
                gap: '6px',
                flexWrap: 'wrap',
                alignItems: 'center',
                pointerEvents: 'none'
              }}
            >
              <span style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>
                In Vessel:
              </span>
              {Array.from(new Set(vesselChemicals)).map(id => {
                const chem = CHEMICAL_DATABASE[id];
                if (!chem) return null;
                return (
                  <span
                    key={id}
                    style={{
                      fontSize: '10px',
                      fontFamily: 'Fira Code',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: 'rgba(15, 23, 42, 0.85)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: '#e2e8f0'
                    }}
                  >
                    {chem.formula}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Reaction Inference Card */}
        {fillLevel > 0 && (
          <div
            className="glass-panel"
            style={{
              padding: '14px',
              borderLeft: `4px solid ${reactionOutcome.identifiedIon ? 'var(--safe)' : 'var(--primary)'}`,
              marginBottom: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Observation & Inference
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {titrateVolume > 0 && (
                  <span style={{ fontSize: '10px', background: 'rgba(6,182,212,0.15)', color: 'var(--secondary)', padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>
                    Dripped: {titrateVolume.toFixed(1)} ml
                  </span>
                )}
                {reactionOutcome.identifiedIon && (
                  <span style={{ fontSize: '10px', background: 'rgba(16,185,129,0.15)', color: 'var(--safe)', padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>
                    Ion Identified: {reactionOutcome.identifiedIon}
                  </span>
                )}
              </div>
            </div>
            <p style={{ fontSize: '13px', fontWeight: '600', color: '#f1f5f9' }}>
              {reactionOutcome.inference}
            </p>
            <p style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.4' }}>
              {reactionOutcome.explanation}
            </p>
            {reactionOutcome.balancedEquation && (
              <code style={{ fontSize: '10.5px', color: 'var(--secondary)', fontFamily: 'Fira Code', marginTop: '4px', background: 'rgba(0,0,0,0.2)', padding: '6px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.03)' }}>
                {reactionOutcome.balancedEquation}
              </code>
            )}
          </div>
        )}

        {/* Apparatus controls */}
        <ApparatusControls
          onAdd={handleAddChemical}
          onHeat={handleHeatToggle}
          onStir={handleStir}
          onFilter={handleFilter}
          onReset={handleReset}
          isHeating={isHeating}
          isStirring={isStirring}
          hasChemicalSelected={selectedChemicalId !== null}
          useExcess={useExcess}
          onToggleExcess={() => setUseExcess(!useExcess)}
          isTitrating={isTitrating}
          onToggleTitration={() => setIsTitrating(!isTitrating)}
          titrationRate={titrationRate}
          onRateChange={setTitrationRate}
        />
      </div>

      {/* 3. RIGHT PANEL: Navigation Tabs / AI assistant / Quiz / Report */}
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {/* Navigation tabs */}
        <div
          style={{
            display: 'flex',
            background: 'rgba(15, 23, 42, 0.45)',
            borderBottom: '1px solid var(--glass-border)',
            padding: '10px 16px 0',
            gap: '8px'
          }}
        >
          {([
            { id: 'chat', label: 'AI Assistant' },
            { id: 'quiz', label: 'Viva Quiz' },
            { id: 'report', label: 'Lab Report' }
          ] as const).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                fontSize: '13px',
                padding: '10px 14px',
                border: 'none',
                background: 'transparent',
                borderBottom: `3px solid ${activeTab === tab.id ? 'var(--primary)' : 'transparent'}`,
                color: activeTab === tab.id ? 'white' : '#94a3b8',
                borderRadius: '8px 8px 0 0',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {tab.id === 'chat' && <FlaskConical size={14} />}
              {tab.id === 'quiz' && <HelpCircle size={14} />}
              {tab.id === 'report' && <FileText size={14} />}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content wrapper */}
        <div style={{ flex: 1, overflow: 'hidden', padding: '16px' }}>
          {activeTab === 'chat' && <AiAssistant onExecuteCommand={handleAssistantCommand} />}
          {activeTab === 'quiz' && (
            <QuizPanel mastery={mastery} onUpdateMastery={handleUpdateMastery} />
          )}
          {activeTab === 'report' && (
            <LabReportPanel
              actionLogs={actionLogs}
              observedStates={observedStates}
              finalOutcome={reactionOutcome}
              onClearLogs={() => {
                setActionLogs([]);
                setObservedStates([]);
              }}
            />
          )}
        </div>
      </div>

      {/* Safety Overlay Dialog */}
      <SafetyOverlay
        report={safetyReport}
        hasPendingAction={pendingAction !== null}
        onDismiss={() => {
          const action = pendingAction;
          setPendingAction(null);
          setSafetyReport({ isSafe: true, dangerLevel: 'none' });
          if (action) {
            commitChemicalAddition(
              action.chemicals,
              action.actions,
              `${action.label} (Safety warning acknowledged)`,
              action.fillDelta,
              action.pourColor
            );
          }
        }}
        onReset={handleReset}
      />
    </div>
  );
};
export default App;
