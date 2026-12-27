import React from 'react';
import { Flame, Wind, Filter, Trash2, Plus, Sparkles, Sliders } from 'lucide-react';

interface ApparatusControlsProps {
  onAdd: () => void;
  onHeat: () => void;
  onStir: () => void;
  onFilter: () => void;
  onReset: () => void;
  isHeating: boolean;
  isStirring: boolean;
  hasChemicalSelected: boolean;
  useExcess: boolean;
  onToggleExcess: () => void;
  isTitrating: boolean;
  onToggleTitration: () => void;
  titrationRate: number;
  onRateChange: (rate: number) => void;
}

export const ApparatusControls: React.FC<ApparatusControlsProps> = ({
  onAdd,
  onHeat,
  onStir,
  onFilter,
  onReset,
  isHeating,
  isStirring,
  hasChemicalSelected,
  useExcess,
  onToggleExcess,
  isTitrating,
  onToggleTitration,
  titrationRate,
  onRateChange
}) => {
  return (
    <div
      className="glass-panel"
      style={{
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="section-label">Bench Controls</h3>
        <button
          onClick={onReset}
          className="btn-danger-soft"
          style={{ padding: '4px 10px', fontSize: '11.5px' }}
        >
          <Trash2 size={13} /> Clean Vessel
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
        <button
          onClick={onAdd}
          disabled={!hasChemicalSelected}
          className="btn-primary"
          style={{ padding: '9px 10px', fontSize: '12.5px' }}
        >
          <Plus size={15} /> Add
        </button>

        <button
          onClick={onStir}
          className="btn-secondary"
          style={{
            padding: '9px 10px',
            fontSize: '12.5px',
            background: isStirring ? 'var(--secondary-tint)' : 'var(--bg-subtle)',
            borderColor: isStirring ? 'var(--secondary-border)' : 'var(--border-subtle)',
            color: isStirring ? 'var(--secondary)' : 'var(--text-primary)'
          }}
        >
          <Wind size={15} /> Stir
        </button>

        <button
          onClick={onHeat}
          className="btn-secondary"
          style={{
            padding: '9px 10px',
            fontSize: '12.5px',
            background: isHeating ? 'var(--danger-tint)' : 'var(--bg-subtle)',
            borderColor: isHeating ? 'var(--danger-border)' : 'var(--border-subtle)',
            color: isHeating ? 'var(--danger)' : 'var(--text-primary)'
          }}
        >
          <Flame size={15} /> {isHeating ? 'Stop Heat' : 'Heat'}
        </button>

        <button
          onClick={onFilter}
          className="btn-secondary"
          style={{ padding: '9px 10px', fontSize: '12.5px' }}
        >
          <Filter size={15} /> Filter
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingTop: '10px',
          borderTop: '1px solid var(--border-subtle)'
        }}
      >
        {/* Excess reagent toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
          <Sparkles size={14} style={{ color: 'var(--primary)' }} />
          <span>Add in excess</span>
          <button
            type="button"
            role="switch"
            aria-checked={useExcess}
            aria-label="Toggle add reagent in excess"
            onClick={onToggleExcess}
            style={{
              width: '36px',
              height: '20px',
              padding: '2px',
              borderRadius: '999px',
              background: useExcess ? 'var(--primary)' : '#2f473d',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: useExcess ? 'flex-end' : 'flex-start'
            }}
          >
            <span
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: '#ffffff',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.2)'
              }}
            />
          </button>
        </div>

        {/* Titration Stopcock */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Sliders size={14} style={{ color: 'var(--text-muted)' }} /> Burette valve
          </span>
          <button
            onClick={onToggleTitration}
            style={{
              fontSize: '12px',
              padding: '4px 10px',
              borderRadius: '6px',
              background: isTitrating ? 'var(--danger-tint)' : 'var(--safe-tint)',
              border: `1px solid ${isTitrating ? 'var(--danger-border)' : 'var(--safe-border)'}`,
              color: isTitrating ? 'var(--danger)' : 'var(--safe)'
            }}
          >
            {isTitrating ? 'Close Stopcock' : 'Open Stopcock'}
          </button>
        </div>
      </div>

      {isTitrating && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 10px',
            background: 'var(--bg-main)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '7px'
          }}
        >
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
            Drip speed
          </span>
          <input
            type="range"
            min="1"
            max="5"
            value={titrationRate}
            aria-label="Titration drip speed in drops per second"
            onChange={(e) => onRateChange(parseInt(e.target.value, 10))}
            style={{ flex: 1, padding: 0, cursor: 'pointer', accentColor: 'var(--primary)', border: 'none', boxShadow: 'none' }}
          />
          <span style={{ fontSize: '11.5px', fontFamily: 'var(--mono)', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
            {titrationRate} drops/s
          </span>
        </div>
      )}
    </div>
  );
};
