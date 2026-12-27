import React, { useState } from 'react';
import {
  selectAdaptiveQuestion,
  updateMastery,
  getInitialMastery,
  getAverageMastery,
  getWeakestCategory
} from '../services/quizService';
import type { QuizQuestion, StudentMastery } from '../services/quizService';
import { Award, CheckCircle, XCircle, ArrowRight, BrainCircuit, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';

interface QuizPanelProps {
  mastery: StudentMastery;
  onUpdateMastery: (newMastery: StudentMastery) => void;
}

export const QuizPanel: React.FC<QuizPanelProps> = ({
  mastery,
  onUpdateMastery
}) => {
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion>(() =>
    selectAdaptiveQuestion(mastery)
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [answeredIds, setAnsweredIds] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const handleAnswerSubmit = (optionIndex: number) => {
    if (isAnswered) return;

    setSelectedOption(optionIndex);
    setIsAnswered(true);

    const isCorrect = optionIndex === currentQuestion.correctAnswerIndex;

    if (isCorrect) {
      setStreak(prev => prev + 1);
      setCorrectCount(prev => prev + 1);
      confetti({
        particleCount: 40,
        spread: 45,
        origin: { y: 0.8 },
        colors: ['#2f9e6f', '#4ade80', '#6ea8dc']
      });
    } else {
      setStreak(0);
    }

    const cat = currentQuestion.category;
    const updatedVal = updateMastery(mastery[cat], isCorrect);
    onUpdateMastery({
      ...mastery,
      [cat]: updatedVal
    });
    setAnsweredIds(prev => [...prev, currentQuestion.id]);
  };

  const handleNext = () => {
    setSelectedOption(null);
    setIsAnswered(false);
    setCurrentQuestion(selectAdaptiveQuestion(mastery, answeredIds));
  };

  const handleResetQuiz = () => {
    const baseline = getInitialMastery();
    onUpdateMastery(baseline);
    setSelectedOption(null);
    setIsAnswered(false);
    setAnsweredIds([]);
    setStreak(0);
    setCorrectCount(0);
    setCurrentQuestion(selectAdaptiveQuestion(baseline));
  };

  const avgPercent = Math.round(getAverageMastery(mastery) * 100);
  const weakestCategory = getWeakestCategory(mastery);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '16px',
        background: 'var(--bg-surface)',
        overflowY: 'auto'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BrainCircuit size={18} style={{ color: 'var(--primary)' }} />
          <div>
            <h2 style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
              Viva Practice
            </h2>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
              Score {correctCount}/{answeredIds.length} · Avg {avgPercent}%
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: 'var(--bg-subtle)',
              padding: '3px 8px',
              borderRadius: '6px',
              border: '1px solid var(--border-subtle)'
            }}
            title="Current streak"
          >
            <Award size={12} style={{ color: 'var(--warning)' }} />
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {streak}
            </span>
          </div>
          <button
            onClick={handleResetQuiz}
            className="btn-danger-soft"
            title="Reset quiz mastery to baseline (15%)"
            aria-label="Reset quiz mastery"
            style={{ padding: '5px', borderRadius: '6px' }}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Question Card */}
      <div
        style={{
          background: 'var(--bg-main)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '8px',
          padding: '14px',
          marginBottom: '16px'
        }}
      >
        <span
          style={{
            fontSize: '10.5px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: 'var(--primary)',
            fontWeight: 600,
            background: 'var(--primary-tint)',
            border: '1px solid var(--primary-border)',
            padding: '2px 7px',
            borderRadius: '5px'
          }}
        >
          {currentQuestion.category.replace('_', ' ')}
        </span>
        <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '10px', lineHeight: 1.45 }}>
          {currentQuestion.question}
        </h4>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginTop: '14px' }}>
          {currentQuestion.options.map((opt, idx) => {
            let border = '1px solid var(--border-subtle)';
            let bg = 'var(--bg-surface)';
            let textColor = 'var(--text-primary)';
            let cursor: React.CSSProperties['cursor'] = 'pointer';

            if (isAnswered) {
              cursor = 'default';
              if (idx === currentQuestion.correctAnswerIndex) {
                border = '1px solid var(--safe-border)';
                bg = 'var(--safe-tint)';
                textColor = 'var(--safe)';
              } else if (idx === selectedOption) {
                border = '1px solid var(--danger-border)';
                bg = 'var(--danger-tint)';
                textColor = 'var(--danger)';
              } else {
                bg = 'var(--bg-surface)';
                textColor = 'var(--text-muted)';
              }
            }

            return (
              <button
                key={idx}
                onClick={() => handleAnswerSubmit(idx)}
                disabled={isAnswered}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 12px',
                  borderRadius: '7px',
                  border,
                  background: bg,
                  color: textColor,
                  fontSize: '12.5px',
                  fontWeight: isAnswered && idx === currentQuestion.correctAnswerIndex ? 600 : 400,
                  cursor,
                  justifyContent: 'space-between',
                  gap: '8px'
                }}
              >
                <span>{opt}</span>
                {isAnswered && idx === currentQuestion.correctAnswerIndex && (
                  <CheckCircle size={15} style={{ color: 'var(--safe)', flexShrink: 0 }} />
                )}
                {isAnswered && idx === selectedOption && idx !== currentQuestion.correctAnswerIndex && (
                  <XCircle size={15} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                )}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div
            style={{
              marginTop: '12px',
              padding: '10px 12px',
              borderRadius: '7px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderLeft: `3px solid ${selectedOption === currentQuestion.correctAnswerIndex ? 'var(--safe)' : 'var(--danger)'}`,
              fontSize: '12.5px',
              color: 'var(--text-secondary)',
              lineHeight: 1.5
            }}
          >
            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '2px', fontSize: '12px' }}>
              Explanation
            </strong>
            {currentQuestion.explanation}
          </div>
        )}

        {isAnswered && (
          <button
            onClick={handleNext}
            className="btn-primary"
            style={{ width: '100%', marginTop: '12px', padding: '8px 14px', fontSize: '13px' }}
          >
            Next Question <ArrowRight size={14} />
          </button>
        )}
      </div>

      {/* Mastery Bars */}
      <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px', gap: '8px' }}>
          <h4 className="section-label">Concept Mastery (BKT)</h4>
          {mastery[weakestCategory] < 0.5 && (
            <span style={{ fontSize: '11px', color: 'var(--warning)', fontWeight: 500, textTransform: 'capitalize' }}>
              Focus: {weakestCategory.replace('_', ' ')}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          {Object.entries(mastery).map(([cat, val]) => {
            const displayCat = cat.replace('_', ' ');
            const percent = Math.round(val * 100);
            let barColor = 'var(--danger)';
            if (val > 0.7) barColor = 'var(--safe)';
            else if (val > 0.4) barColor = 'var(--warning)';

            return (
              <div key={cat} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <span style={{ textTransform: 'capitalize' }}>{displayCat}</span>
                  <span style={{ color: barColor, fontWeight: 600, fontFamily: 'var(--mono)', fontVariantNumeric: 'tabular-nums' }}>
                    {percent}%
                  </span>
                </div>
                <div style={{ width: '100%', height: '6px', background: 'var(--bg-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      background: barColor,
                      width: `${percent}%`,
                      borderRadius: '999px',
                      transition: 'width 0.4s ease, background-color 0.3s ease'
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
