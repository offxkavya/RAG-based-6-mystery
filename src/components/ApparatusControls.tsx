import React from 'react';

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
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="section-label">Apparatus</h3>
        <button
          onClick={onReset}
          className="btn-danger-soft"
          style={{ padding: '3px 8px', fontSize: '11px', fontFamily: 'var(--mono)' }}
        >
          Clean vessel
        </button>
      </div>

      {/* Physical Instrument Action Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr 1fr 1fr', gap: '6px' }}>
        <button
          onClick={onAdd}
          disabled={!hasChemicalSelected}
          className="btn-primary"
          style={{ padding: '8px 10px', fontSize: '12.5px' }}
        >
          + Add Reagent
        </button>

        <button
          onClick={onStir}
          className="btn-secondary"
          style={{
            padding: '8px 10px',
            fontSize: '12.5px',
            borderColor: isStirring ? 'var(--secondary-border)' : 'var(--border-subtle)',
            background: isStirring ? 'var(--secondary-tint)' : 'var(--bg-subtle)'
          }}
        >
          <span
            className="status-dot"
            style={{ background: isStirring ? 'var(--secondary)' : 'var(--border-strong)' }}
          />
          Stir
        </button>

        <button
          onClick={onHeat}
          className="btn-secondary"
          style={{
            padding: '8px 10px',
            fontSize: '12.5px',
            borderColor: isHeating ? 'var(--danger-border)' : 'var(--border-subtle)',
            background: isHeating ? 'var(--danger-tint)' : 'var(--bg-subtle)'
          }}
        >
          <span
            className="status-dot"
            style={{ background: isHeating ? 'var(--danger)' : 'var(--border-strong)' }}
          />
          {isHeating ? 'Stop heat' : 'Heat'}
        </button>

        <button
          onClick={onFilter}
          className="btn-secondary"
          style={{ padding: '8px 10px', fontSize: '12.5px' }}
        >
          Filter
        </button>
      </div>

      {/* Secondary Switches Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingTop: '9px',
          borderTop: '1px solid var(--border-subtle)'
        }}
      >
        {/* Excess switch */}
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            color: 'var(--text-secondary)',
            cursor: 'pointer'
          }}
        >
          <input
            type="checkbox"
            checked={useExcess}
            onChange={onToggleExcess}
            style={{
              width: '14px',
              height: '14px',
              accentColor: 'var(--accent)',
              cursor: 'pointer',
              padding: 0
            }}
          />
          Add in excess
        </label>

        {/* Burette stopcock */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11.5px', fontFamily: 'var(--mono)', color: 'var(--text-muted)' }}>
            Stopcock
          </span>
          <button
            onClick={onToggleTitration}
            className="btn-secondary"
            style={{
              fontSize: '11.5px',
              padding: '3px 9px',
              borderColor: isTitrating ? 'var(--accent-border)' : 'var(--border-subtle)',
              background: isTitrating ? 'var(--accent-tint)' : 'var(--bg-well)',
              color: isTitrating ? 'var(--accent)' : 'var(--text-primary)'
            }}
          >
            <span
              className="status-dot"
              style={{ background: isTitrating ? 'var(--accent)' : 'var(--border-strong)' }}
            />
            {isTitrating ? 'Close' : 'Open'}
          </button>
        </div>
      </div>

      {isTitrating && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '7px 10px',
            background: 'var(--bg-well)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '4px'
          }}
        >
          <span style={{ fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            Drip rate
          </span>
          <input
            type="range"
            min="1"
            max="5"
            value={titrationRate}
            aria-label="Titration drip speed in drops per second"
            onChange={(e) => onRateChange(parseInt(e.target.value, 10))}
            style={{ flex: 1, padding: 0, cursor: 'pointer', accentColor: 'var(--accent)', border: 'none' }}
          />
          <span style={{ fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
            {titrationRate}/s
          </span>
        </div>
      )}
    </div>
  );
};
