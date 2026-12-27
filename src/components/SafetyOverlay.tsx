import React, { useEffect } from 'react';
import { AlertOctagon, ShieldAlert, RotateCcw, Play } from 'lucide-react';
import type { SafetyReport } from '../services/safetyClassifier';

interface SafetyOverlayProps {
  report: SafetyReport;
  onDismiss: () => void;
  onReset: () => void;
  hasPendingAction?: boolean;
}

export const SafetyOverlay: React.FC<SafetyOverlayProps> = ({
  report,
  onDismiss,
  onReset,
  hasPendingAction = false
}) => {
  useEffect(() => {
    if (report.dangerLevel === 'none') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [report.dangerLevel, onDismiss]);

  if (report.dangerLevel === 'none') return null;

  const isHighDanger = report.dangerLevel === 'high';
  const color = isHighDanger ? 'var(--danger)' : 'var(--warning)';
  const tint = isHighDanger ? 'var(--danger-tint)' : 'var(--warning-tint)';
  const border = isHighDanger ? 'var(--danger-border)' : 'var(--warning-border)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-overlay-title"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(8, 14, 11, 0.65)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        style={{
          maxWidth: '520px',
          width: '100%',
          background: 'var(--bg-surface)',
          border: `1px solid ${border}`,
          borderTop: `3px solid ${color}`,
          borderRadius: '10px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.45)',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              background: tint,
              border: `1px solid ${border}`,
              borderRadius: '8px',
              padding: '9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isHighDanger ? (
              <AlertOctagon size={24} style={{ color }} />
            ) : (
              <ShieldAlert size={24} style={{ color }} />
            )}
          </div>
          <div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color
              }}
            >
              {report.dangerLevel} hazard warning
            </span>
            <h3 id="safety-overlay-title" style={{ fontSize: '17px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
              {report.hazardTitle || 'Dangerous Chemical Combination'}
            </h3>
          </div>
        </div>

        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          {report.explanation}
        </p>

        {report.precautions && report.precautions.length > 0 && (
          <div
            style={{
              background: 'var(--bg-main)',
              padding: '12px 14px',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <span className="section-label">Safety Protocols</span>
            <ul style={{ paddingLeft: '18px', fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '6px' }}>
              {report.precautions.map((prec, i) => (
                <li key={i}>{prec}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
          <button
            onClick={onReset}
            className="btn-primary"
            style={{ flex: 1, padding: '9px 14px', fontSize: '13px' }}
          >
            <RotateCcw size={15} /> Reset Vessel (Safe)
          </button>

          <button
            onClick={onDismiss}
            className="btn-danger-soft"
            style={{ flex: 1, padding: '9px 14px', fontSize: '13px' }}
          >
            <Play size={15} /> {hasPendingAction ? 'Proceed in Simulation' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
