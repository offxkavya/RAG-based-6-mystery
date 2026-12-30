import React, { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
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
        background: 'rgba(10, 13, 11, 0.72)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        style={{
          maxWidth: '480px',
          width: '100%',
          background: 'var(--bg-surface)',
          border: `1px solid ${border}`,
          borderTop: `3px solid ${color}`,
          borderRadius: '4px',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <AlertTriangle size={18} style={{ color, marginTop: '2px', flexShrink: 0 }} />
          <div>
            <span
              style={{
                fontSize: '10.5px',
                fontFamily: 'var(--mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color
              }}
            >
              {report.dangerLevel} hazard
            </span>
            <h3 id="safety-overlay-title" style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
              {report.hazardTitle || 'Incompatible Chemical Mixture'}
            </h3>
          </div>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          {report.explanation}
        </p>

        {report.precautions && report.precautions.length > 0 && (
          <div
            style={{
              background: 'var(--bg-well)',
              padding: '10px 12px',
              borderRadius: '4px',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <span className="section-label">Precautions</span>
            <ul style={{ paddingLeft: '16px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '5px' }}>
              {report.precautions.map((prec, i) => (
                <li key={i}>{prec}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
          <button
            onClick={onReset}
            className="btn-primary"
            style={{ flex: 1, padding: '8px 12px', fontSize: '12.5px' }}
          >
            Reset vessel
          </button>

          <button
            onClick={onDismiss}
            className="btn-danger-soft"
            style={{ flex: 1, padding: '8px 12px', fontSize: '12.5px' }}
          >
            {hasPendingAction ? 'Proceed anyway' : 'Dismiss'}
          </button>
        </div>
      </div>
    </div>
  );
};
