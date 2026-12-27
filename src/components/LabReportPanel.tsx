import React, { useState, useEffect } from 'react';
import { FileText, Download, Edit3, Check, RefreshCw } from 'lucide-react';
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
        padding: '16px',
        background: 'var(--bg-surface)'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={18} style={{ color: 'var(--primary)' }} />
          <h2 style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)' }}>Lab Report</h2>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => setEditMode(!editMode)}
            style={{
              padding: '5px 9px',
              fontSize: '11.5px',
              borderRadius: '6px',
              background: editMode ? 'var(--safe-tint)' : 'var(--bg-subtle)',
              border: `1px solid ${editMode ? 'var(--safe-border)' : 'var(--border-subtle)'}`,
              color: editMode ? 'var(--safe)' : 'var(--text-secondary)'
            }}
          >
            {editMode ? <Check size={12} /> : <Edit3 size={12} />}
            {editMode ? 'Done' : 'Edit'}
          </button>
          <button
            onClick={handleClear}
            className="btn-danger-soft"
            style={{ padding: '5px 9px', fontSize: '11.5px', borderRadius: '6px' }}
          >
            <RefreshCw size={12} /> Reset
          </button>
        </div>
      </div>

      {actionLogs.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>
          <FileText size={36} style={{ opacity: 0.35 }} />
          <span style={{ fontSize: '13px', maxWidth: '240px', lineHeight: 1.5 }}>
            Your procedure steps and observations will be recorded here automatically.
          </span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
          {/* Student Metadata */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px', gap: '8px' }}>
            <input
              type="text"
              placeholder="Student name (optional)"
              aria-label="Student name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              style={{ fontSize: '12.5px', padding: '6px 10px', background: 'var(--bg-main)' }}
            />
            <input
              type="text"
              placeholder="Roll no."
              aria-label="Roll number"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              style={{ fontSize: '12.5px', padding: '6px 10px', background: 'var(--bg-main)' }}
            />
          </div>

          {/* Aim */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Aim</span>
            {editMode ? (
              <textarea
                value={report.aim}
                onChange={(e) => handleFieldChange('aim', e.target.value)}
                style={{ fontSize: '12.5px', width: '100%', minHeight: '60px' }}
              />
            ) : (
              <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5 }}>{report.aim}</p>
            )}
          </div>

          {/* Materials */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Apparatus & Reagents</span>
            <ul style={{ paddingLeft: '18px', fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {report.materials.map((mat, i) => (
                <li key={i}>{mat}</li>
              ))}
            </ul>
          </div>

          {/* Theory */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Theory</span>
            {editMode ? (
              <textarea
                value={report.theory}
                onChange={(e) => handleFieldChange('theory', e.target.value)}
                style={{ fontSize: '12.5px', width: '100%', minHeight: '90px' }}
              />
            ) : (
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{report.theory}</p>
            )}
          </div>

          {/* Observations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span className="section-label">Observation Table</span>
            <div style={{ overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '7px 8px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Step</th>
                    <th style={{ padding: '7px 8px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Observation</th>
                    <th style={{ padding: '7px 8px', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Inference</th>
                  </tr>
                </thead>
                <tbody>
                  {report.observations.map((obs, i) => (
                    <tr key={i} style={{ borderBottom: i === report.observations.length - 1 ? 'none' : '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '7px 8px', verticalAlign: 'top', color: 'var(--text-muted)' }}>{obs.step}</td>
                      <td style={{ padding: '7px 8px', verticalAlign: 'top' }}>{obs.observation}</td>
                      <td style={{ padding: '7px 8px', verticalAlign: 'top', color: 'var(--primary)', fontWeight: 500 }}>{obs.inference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Equations */}
          {report.equations.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span className="section-label">Chemical Equations</span>
              <div style={{ background: 'var(--bg-main)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                {report.equations.map((eq, i) => (
                  <code key={i} style={{ display: 'block', fontSize: '11.5px', color: 'var(--text-primary)', margin: '4px 0' }}>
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
                style={{ fontSize: '12.5px', width: '100%', minHeight: '60px' }}
              />
            ) : (
              <p style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500, lineHeight: 1.5 }}>{report.result}</p>
            )}
          </div>

          {/* Precautions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="section-label">Precautions</span>
            <ul style={{ paddingLeft: '18px', fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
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
            style={{ width: '100%', padding: '10px', fontSize: '13px', marginTop: '4px' }}
          >
            <Download size={15} /> {exporting ? 'Generating PDF...' : 'Export Lab Report (PDF)'}
          </button>
        </div>
      )}
    </div>
  );
};
