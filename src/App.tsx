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

import { FlaskConical, HelpCircle, FileText, MessageSquare } from 'lucide-react';
import confetti from 'canvas-confetti';

export const App: React.FC = () => {
  const [vesselType, setVesselType] = useState<'test_tube' | 'beaker' | 'burette'>('test_tube');
  const [vesselChemicals, setVesselChemicals] = useState<string[]>([]);
  const [vesselTemperature, setVesselTemperature] = useState<number>(25);
  const [actionHistory, setActionHistory] = useState<string[]>([]);
  const [fillLevel, setFillLevel] = useState<number>(0);

  const [isHeating, setIsHeating] = useState(false);
  const [isStirring, setIsStirring] = useState(false);
  const [useExcess, setUseExcess] = useState(false);

  const [isPouring, setIsPouring] = useState(false);
  const [pouringColor, setPouringColor] = useState<string>('');

  const [selectedChemicalId, setSelectedChemicalId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'chat' | 'quiz' | 'report'>('chat');

  const [actionLogs, setActionLogs] = useState<string[]>([]);
  const [observedStates, setObservedStates] = useState<ReactionOutcome[]>([]);

  const [safetyReport, setSafetyReport] = useState<SafetyReport>({ isSafe: true, dangerLevel: 'none' });
  const [pendingAction, setPendingAction] = useState<{
    chemicals: string[];
    actions: string[];
    label: string;
    fillDelta: number;
    pourColor: string;
  } | null>(null);

  const [mastery, setMastery] = useState<StudentMastery>(() => loadSavedMastery());

  const handleUpdateMastery = (next: StudentMastery) => {
    setMastery(next);
    saveMastery(next);
  };

  const [isTitrating, setIsTitrating] = useState(false);
  const [titrationRate, setTitrationRate] = useState(2);
  const [titrateVolume, setTitrateVolume] = useState(0);
  const titrationIntervalRef = useRef<number | null>(null);
  const pourTimeoutRef = useRef<number | null>(null);
  const lastCelebratedIonRef = useRef<string | undefined>(undefined);

  const [reactionOutcome, setReactionOutcome] = useState<ReactionOutcome>(() =>
    evaluateReaction([], 25, [], 0)
  );

  useEffect(() => {
    setReactionOutcome(evaluateReaction(vesselChemicals, vesselTemperature, actionHistory, titrateVolume));
  }, [vesselChemicals, vesselTemperature, actionHistory, titrateVolume]);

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

  const vesselChemicalsRef = useRef<string[]>(vesselChemicals);
  const vesselTempRef = useRef<number>(vesselTemperature);
  const actionHistoryRef = useRef<string[]>(actionHistory);
  useEffect(() => { vesselChemicalsRef.current = vesselChemicals; }, [vesselChemicals]);
  useEffect(() => { vesselTempRef.current = vesselTemperature; }, [vesselTemperature]);
  useEffect(() => { actionHistoryRef.current = actionHistory; }, [actionHistory]);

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
    setObservedStates(prev => [...prev, evaluateReaction(chems, temp, actions, vol)]);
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
          particleCount: 65,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#0f6e6e', '#15803d', '#1d4ed8']
        });
      }
    }, 600);
  };

  const handleAddChemical = () => {
    if (!selectedChemicalId || isPouring) return;
    const chem = CHEMICAL_DATABASE[selectedChemicalId];
    if (!chem) return;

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

  const handlePresetLoad = (
    presetName: string,
    chemicals: string[],
    type: 'test_tube' | 'beaker' | 'burette',
    fill: number,
    actions: string[] = []
  ) => {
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
      return 'Loaded the titration beaker and opened the KMnO4 stopcock. Watch for the faint permanent pale pink endpoint.';
    }
    if (cmd.action === 'add' && cmd.chemicals.length > 0) {
      const mergedChems = Array.from(new Set([...vesselChemicals, ...cmd.chemicals]));
      const nextActions = [...actionHistory, 'add'];
      if (cmd.excess && !nextActions.includes('excess_reagent')) {
        nextActions.push('excess_reagent');
      }
      const names = cmd.chemicals.map(id => CHEMICAL_DATABASE[id]?.name || id).join(', ');
      const label = `Bench Command: Added ${names}${cmd.excess ? ' (in excess)' : ''}.`;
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
        return `Safety pause: ${safety.hazardTitle || 'Hazardous combination detected'}. Review the warning dialog before proceeding.`;
      }

      setVesselChemicals(mergedChems);
      setActionHistory(nextActions);
      setFillLevel(prev => Math.min(90, prev + fillDelta));
      logAction(label, mergedChems, vesselTemperature, nextActions, titrateVolume);
      const outcome = evaluateReaction(mergedChems, vesselTemperature, nextActions, titrateVolume);
      if (outcome.identifiedIon && outcome.identifiedIon !== lastCelebratedIonRef.current) {
        lastCelebratedIonRef.current = outcome.identifiedIon;
        confetti({ particleCount: 65, spread: 60, origin: { y: 0.6 }, colors: ['#0f6e6e', '#15803d', '#1d4ed8'] });
      }
      return `${label} Observation: ${outcome.inference}`;
    }
    return 'Command recognized, but no matching reagent was specified.';
  };

  const presets = [
    { label: 'Pb²⁺ Lead', name: 'Lead Cation Test', chems: ['pb_no3_2'], vessel: 'test_tube' as const, fill: 20, actions: [] },
    { label: 'Cu²⁺ Copper', name: 'Copper Cation Test', chems: ['cu_so4'], vessel: 'test_tube' as const, fill: 20, actions: [] },
    { label: 'Ni²⁺ DMG', name: 'Nickel DMG Test', chems: ['ni_so4', 'nh4_oh'], vessel: 'test_tube' as const, fill: 40, actions: [] },
    { label: 'Al³⁺ Lake', name: 'Aluminum Lake Test', chems: ['al_cl3', 'blue_litmus'], vessel: 'test_tube' as const, fill: 40, actions: [] },
    { label: 'NO₃⁻ Brown Ring', name: 'Brown Ring Test', chems: ['k_no3', 'fe_so4_aq'], vessel: 'test_tube' as const, fill: 40, actions: [] },
    { label: 'KMnO₄ / Mohr', name: 'KMnO₄ vs Mohr\'s Salt Titration', chems: ['fe_so4_aq', 'dil_h2so4'], vessel: 'beaker' as const, fill: 30, actions: [] },
    { label: 'KMnO₄ / Oxalic', name: 'KMnO₄ vs Oxalic Acid Titration', chems: ['oxalic_acid', 'dil_h2so4'], vessel: 'beaker' as const, fill: 30, actions: [] },
    { label: 'Biuret Protein', name: 'Protein Biuret Test', chems: ['egg_albumin', 'na_oh'], vessel: 'test_tube' as const, fill: 35, actions: [] },
    { label: 'Fehling Sugar', name: 'Fehling\'s Reducing Sugar Test', chems: ['glucose_sol', 'cu_so4', 'na_oh'], vessel: 'test_tube' as const, fill: 50, actions: [] },
    { label: 'Phenol FeCl₃', name: 'Phenol Neutral FeCl₃ Test', chems: ['phenol_pure'], vessel: 'test_tube' as const, fill: 20, actions: [] }
  ];

  const activeCount = new Set(vesselChemicals).size;

  return (
    <div className="app-container">
      {/* 1. LEFT: Reagent Shelf */}
      <ChemicalShelf
        onSelectChemical={setSelectedChemicalId}
        selectedChemicalId={selectedChemicalId}
      />

      {/* 2. CENTER: Lab Bench */}
      <main
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflowY: 'auto',
          padding: '18px 22px',
          gap: '14px',
          background: 'var(--bg-main)'
        }}
      >
        {/* Top Bar */}
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <FlaskConical size={17} color="#ffffff" />
            </div>
            <div>
              <h1 style={{ fontSize: '15.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                ChemLab
              </h1>
              <p style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Class XII Practical Chemistry Workbench
              </p>
            </div>
          </div>

          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 500,
              padding: '4px 10px',
              borderRadius: '999px',
              background: activeCount > 0 ? 'var(--primary-tint)' : '#ffffff',
              border: `1px solid ${activeCount > 0 ? 'var(--primary-border)' : 'var(--border-subtle)'}`,
              color: activeCount > 0 ? 'var(--primary)' : 'var(--text-muted)'
            }}
          >
            {activeCount === 0 ? 'Vessel empty' : `${activeCount} reagent${activeCount === 1 ? '' : 's'} active`}
          </span>
        </header>

        {/* Experiment Presets */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span className="section-label">Experiment Presets</span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {presets.map(preset => (
              <button
                key={preset.label}
                onClick={() => handlePresetLoad(preset.name, preset.chems, preset.vessel, preset.fill, preset.actions)}
                className="preset-btn"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* Vessel Stage */}
        <section
          className="glass-panel"
          style={{
            flex: 1,
            minHeight: '300px',
            position: 'relative',
            background: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px 20px 24px'
          }}
        >
          {/* Segmented Glassware Selector */}
          <div
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              display: 'inline-flex',
              background: 'var(--bg-subtle)',
              padding: '3px',
              borderRadius: '7px',
              border: '1px solid var(--border-subtle)',
              gap: '2px'
            }}
          >
            {(['test_tube', 'beaker', 'burette'] as const).map(vt => {
              const active = vesselType === vt;
              return (
                <button
                  key={vt}
                  onClick={() => setVesselType(vt)}
                  style={{
                    fontSize: '11.5px',
                    fontWeight: active ? 600 : 500,
                    padding: '4px 10px',
                    borderRadius: '5px',
                    background: active ? '#ffffff' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    border: active ? '1px solid var(--border-subtle)' : '1px solid transparent',
                    boxShadow: active ? '0 1px 1px rgba(15, 23, 42, 0.04)' : 'none',
                    textTransform: 'capitalize'
                  }}
                >
                  {vt.replace('_', ' ')}
                </button>
              );
            })}
          </div>

          {/* Active Vessel Chips */}
          {vesselChemicals.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '14px',
                left: '14px',
                maxWidth: '52%',
                display: 'flex',
                gap: '5px',
                flexWrap: 'wrap',
                alignItems: 'center',
                pointerEvents: 'none'
              }}
            >
              {Array.from(new Set(vesselChemicals)).map(id => {
                const chem = CHEMICAL_DATABASE[id];
                if (!chem) return null;
                return (
                  <span
                    key={id}
                    style={{
                      fontSize: '11px',
                      fontFamily: 'var(--mono)',
                      padding: '2px 7px',
                      borderRadius: '5px',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)'
                    }}
                  >
                    {chem.formula}
                  </span>
                );
              })}
            </div>
          )}

          {/* Canvas */}
          <div style={{ width: '160px', height: '270px', position: 'relative', marginTop: '24px' }}>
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
        </section>

        {/* Observation & Inference Card */}
        {fillLevel > 0 && (
          <section
            className="glass-panel"
            style={{
              padding: '13px 15px',
              borderLeft: `3px solid ${reactionOutcome.identifiedIon ? 'var(--safe)' : 'var(--primary)'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '5px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="section-label">Observation & Inference</span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {titrateVolume > 0 && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontFamily: 'var(--mono)',
                      background: 'var(--secondary-tint)',
                      border: '1px solid var(--secondary-border)',
                      color: 'var(--secondary)',
                      padding: '1px 7px',
                      borderRadius: '5px',
                      fontWeight: 500
                    }}
                  >
                    {titrateVolume.toFixed(1)} mL dripped
                  </span>
                )}
                {reactionOutcome.identifiedIon && (
                  <span
                    style={{
                      fontSize: '11px',
                      background: 'var(--safe-tint)',
                      border: '1px solid var(--safe-border)',
                      color: 'var(--safe)',
                      padding: '1px 7px',
                      borderRadius: '5px',
                      fontWeight: 600
                    }}
                  >
                    Confirmed: {reactionOutcome.identifiedIon}
                  </span>
                )}
              </div>
            </div>
            <p style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {reactionOutcome.inference}
            </p>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {reactionOutcome.explanation}
            </p>
            {reactionOutcome.balancedEquation && (
              <code
                style={{
                  fontSize: '11.5px',
                  color: 'var(--text-primary)',
                  background: 'var(--bg-main)',
                  padding: '6px 9px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-subtle)',
                  marginTop: '3px'
                }}
              >
                {reactionOutcome.balancedEquation}
              </code>
            )}
          </section>
        )}

        {/* Controls */}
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
      </main>

      {/* 3. RIGHT: Assistant / Viva / Report */}
      <aside
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
          background: '#ffffff',
          borderLeft: '1px solid var(--border-subtle)'
        }}
      >
        {/* Tab Bar */}
        <div
          style={{
            display: 'flex',
            background: 'var(--bg-main)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '0 10px',
            gap: '4px'
          }}
        >
          {([
            { id: 'chat', label: 'Assistant' },
            { id: 'quiz', label: 'Viva Quiz' },
            { id: 'report', label: 'Lab Report' }
          ] as const).map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  fontSize: '12.5px',
                  fontWeight: active ? 600 : 500,
                  padding: '12px 12px 10px',
                  border: 'none',
                  borderBottom: `2px solid ${active ? 'var(--primary)' : 'transparent'}`,
                  borderRadius: 0,
                  background: 'transparent',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                  gap: '6px'
                }}
              >
                {tab.id === 'chat' && <MessageSquare size={14} />}
                {tab.id === 'quiz' && <HelpCircle size={14} />}
                {tab.id === 'report' && <FileText size={14} />}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Panel */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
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
      </aside>

      {/* Safety Dialog */}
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
