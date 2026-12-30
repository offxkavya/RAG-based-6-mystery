import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { generateReportStructure, exportReportToPdf } from '../services/reportGenerator';
import type { LabReportData } from '../services/reportGenerator';
import type { ReactionOutcome } from '../services/reactionEngine';

interface LabReportPanelProps {
  actionLogs: string[];
  observedStates: ReactionOutcome[];
  finalOutcome?: ReactionOutcome;
  onClearLogs: () => void;
}

export const LabReportPanel: React.FC<LabReportPanelProps> = ({
  actionLogs,
  observedStates,
  finalOutcome,
  onClearLogs
}) => {
  const [report, setReport] = useState<LabReportData>(() =>
    generateReportStructure(actionLogs, observedStates, finalOutcome)
  );
  const [editMode, setEditMode] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [studentName, setStudentName] = useState<string>('');
  const [rollNumber, setRollNumber] = useState<string>('');
  const [overrides, setOverrides] = useState<Partial<Pick<LabReportData, 'aim' | 'theory' | 'result'>>>({});

  useEffect(() => {
    const generated = generateReportStructure(actionLogs, observedStates, finalOutcome);
    setReport({
      ...generated,
      ...overrides,
      studentName,
      rollNumber
    });
  }, [actionLogs, observedStates, finalOutcome, overrides, studentName, rollNumber]);

  const handleDownload = async () => {
    setExporting(true);
    try {
      await exportReportToPdf({ ...report, studentName, rollNumber }, 'class_12_chemistry_vlab_report.pdf');
    } finally {
      setExporting(false);
    }
  };

  const handleFieldChange = (field: 'aim' | 'theory' | 'result', value: string) => {
    setOverrides(prev => ({ ...prev, [field]: value }));
  };

  const handleClear = () => {
    setOverrides({});
    setEditMode(false);
    onClearLogs();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflowY: 'auto',
        padding: '14px 16px',
        background: 'var(--bg-surface)'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
        <h2 className="section-label">Lab Record</h2>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={() => setEditMode(!editMode)}
            className="preset-btn"
            style={{
              padding: '4px 8px',
              fontSize: '11px',
              borderColor: editMode ? 'var(--safe-border)' : 'var(--border-subtle)',
              color: editMode ? 'var(--safe)' : 'var(--text-secondary)'
            }}
          >
            {editMode ? 'Done' : 'Edit'}
          </button>
          <button
            onClick={handleClear}
            className="btn-danger-soft"
            style={{ padding: '4px 8px', fontSize: '11px' }}
          >
            Reset
          </button>
        </div>
      </div>

      {actionLogs.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px', color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>
          <span style={{ fontSize: '12.5px', fontFamily: 'var(--mono)' }}>No entries yet</span>
          <span style={{ fontSize: '12px', maxWidth: '230px', lineHeight: 1.5, color: 'var(--text-faint)' }}>
            Actions and observations performed on the bench are recorded here automatically.
          </span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', flex: 1 }}>
          {/* Student Metadata */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 96px', gap: '6px' }}>
            <input
              type="text"
              placeholder="Student name (optional)"
              aria-label="Student name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              style={{ fontSize: '12px', padding: '6px 9px' }}
            />
            <input
              type="text"
              placeholder="Roll no."
              aria-label="Roll number"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              style={{ fontSize: '12px', padding: '6px 9px' }}
            />
          </div>

          {/* Aim */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Aim</span>
            {editMode ? (
              <textarea
                value={report.aim}
                onChange={(e) => handleFieldChange('aim', e.target.value)}
                style={{ fontSize: '12px', width: '100%', minHeight: '56px' }}
              />
            ) : (
              <p style={{ fontSize: '12.5px', color: 'var(--text-primary)', lineHeight: 1.5 }}>{report.aim}</p>
            )}
          </div>

          {/* Materials */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Apparatus & Reagents</span>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {report.materials.join(', ')}
            </p>
          </div>

          {/* Theory */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Theory</span>
            {editMode ? (
              <textarea
                value={report.theory}
                onChange={(e) => handleFieldChange('theory', e.target.value)}
                style={{ fontSize: '12px', width: '100%', minHeight: '84px' }}
              />
            ) : (
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{report.theory}</p>
            )}
          </div>

          {/* Observations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span className="section-label">Observations</span>
            <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-well)', borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 500, fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Step</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 500, fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Obs.</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 500, fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Inference</th>
                  </tr>
                </thead>
                <tbody>
                  {report.observations.map((obs, i) => (
                    <tr key={i} style={{ borderBottom: i === report.observations.length - 1 ? 'none' : '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '6px 8px', verticalAlign: 'top', color: 'var(--text-muted)' }}>{obs.step}</td>
                      <td style={{ padding: '6px 8px', verticalAlign: 'top' }}>{obs.observation}</td>
                      <td style={{ padding: '6px 8px', verticalAlign: 'top', color: 'var(--safe)' }}>{obs.inference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Equations */}
          {report.equations.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <span className="section-label">Equations</span>
              <div style={{ background: 'var(--bg-well)', padding: '8px 10px', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                {report.equations.map((eq, i) => (
                  <code key={i} style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', margin: '3px 0' }}>
                    {eq}
                  </code>
                ))}
              </div>
            </div>
          )}

          {/* Result */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Result</span>
            {editMode ? (
              <textarea
                value={report.result}
                onChange={(e) => handleFieldChange('result', e.target.value)}
                style={{ fontSize: '12px', width: '100%', minHeight: '56px' }}
              />
            ) : (
              <p style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 500, lineHeight: 1.5 }}>{report.result}</p>
            )}
          </div>

          {/* Precautions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Precautions</span>
            <ul style={{ paddingLeft: '16px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {report.precautions.map((prec, i) => (
                <li key={i}>{prec}</li>
              ))}
            </ul>
          </div>

          {/* Export */}
          <button
            onClick={handleDownload}
            disabled={exporting}
            className="btn-primary"
            style={{ width: '100%', padding: '9px 12px', fontSize: '12.5px', marginTop: '4px' }}
          >
            <Download size={14} /> {exporting ? 'Generating PDF...' : 'Export PDF Report'}
          </button>
        </div>
      )}
    </div>
  );
};
