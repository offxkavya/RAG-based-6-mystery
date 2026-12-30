import React, { useState } from 'react';
import {
  selectAdaptiveQuestion,
  updateMastery,
  getInitialMastery,
  getAverageMastery,
  getWeakestCategory
} from '../services/quizService';
import type { QuizQuestion, StudentMastery } from '../services/quizService';

interface QuizPanelProps {
  mastery: StudentMastery;
  onUpdateMastery: (newMastery: StudentMastery) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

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
    } else {
      setStreak(0);
    }

    const cat = currentQuestion.category;
    const updatedVal = updateMastery(mastery[cat], isCorrect);
    onUpdateMastery({ ...mastery, [cat]: updatedVal });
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
        padding: '14px 16px',
        background: 'var(--bg-surface)',
        overflowY: 'auto'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div>
          <h2 className="section-label">Viva Quiz</h2>
          <span style={{ fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text-muted)' }}>
            {correctCount}/{answeredIds.length} correct · avg {avgPercent}% · streak {streak}
          </span>
        </div>
        <button
          onClick={handleResetQuiz}
          className="preset-btn"
          style={{ fontSize: '11px', padding: '4px 8px' }}
          title="Reset quiz mastery to baseline (15%)"
        >
          Reset
        </button>
      </div>

      {/* Question Card */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
        <span
          style={{
            fontSize: '10.5px',
            fontFamily: 'var(--mono)',
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            color: 'var(--accent)'
          }}
        >
          {currentQuestion.category.replace('_', ' ')}
        </span>
        <h4 style={{ fontSize: '13.5px', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.5 }}>
          {currentQuestion.question}
        </h4>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
          {currentQuestion.options.map((opt, idx) => {
            let border = '1px solid var(--border-subtle)';
            let bg = 'var(--bg-well)';
            let textColor = 'var(--text-primary)';
            let letterColor = 'var(--text-muted)';
            let cursor: React.CSSProperties['cursor'] = 'pointer';

            if (isAnswered) {
              cursor = 'default';
              if (idx === currentQuestion.correctAnswerIndex) {
                border = '1px solid var(--safe-border)';
                bg = 'var(--safe-tint)';
                textColor = 'var(--safe)';
                letterColor = 'var(--safe)';
              } else if (idx === selectedOption) {
                border = '1px solid var(--danger-border)';
                bg = 'var(--danger-tint)';
                textColor = 'var(--danger)';
                letterColor = 'var(--danger)';
              } else {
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
                  padding: '8px 10px',
                  borderRadius: '4px',
                  border,
                  background: bg,
                  color: textColor,
                  fontSize: '12.5px',
                  fontWeight: isAnswered && idx === currentQuestion.correctAnswerIndex ? 500 : 400,
                  cursor,
                  justifyContent: 'flex-start',
                  alignItems: 'flex-start',
                  gap: '9px'
                }}
              >
                <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: letterColor, marginTop: '1px', flexShrink: 0 }}>
                  {OPTION_LETTERS[idx]}.
                </span>
                <span style={{ flex: 1, lineHeight: 1.45 }}>{opt}</span>
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div
            style={{
              marginTop: '4px',
              padding: '9px 11px',
              background: 'var(--bg-well)',
              borderLeft: `2px solid ${selectedOption === currentQuestion.correctAnswerIndex ? 'var(--safe)' : 'var(--danger)'}`,
              fontSize: '12px',
              color: 'var(--text-secondary)',
              lineHeight: 1.5
            }}
          >
            {currentQuestion.explanation}
          </div>
        )}

        {isAnswered && (
          <button
            onClick={handleNext}
            className="btn-primary"
            style={{ width: '100%', padding: '8px 12px', fontSize: '12.5px' }}
          >
            Next question →
          </button>
        )}
      </div>

      {/* Mastery Breakdown */}
      <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px', gap: '8px' }}>
          <h4 className="section-label">Mastery (BKT)</h4>
          {mastery[weakestCategory] < 0.5 && (
            <span style={{ fontSize: '10.5px', fontFamily: 'var(--mono)', color: 'var(--warning)', textTransform: 'lowercase' }}>
              focus: {weakestCategory.replace('_', ' ')}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {Object.entries(mastery).map(([cat, val]) => {
            const displayCat = cat.replace('_', ' ');
            const percent = Math.round(val * 100);
            let barColor = 'var(--danger)';
            if (val > 0.7) barColor = 'var(--safe)';
            else if (val > 0.4) barColor = 'var(--warning)';

            return (
              <div key={cat} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  <span style={{ textTransform: 'capitalize' }}>{displayCat}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                    {percent}%
                  </span>
                </div>
                <div style={{ width: '100%', height: '3px', background: 'var(--bg-well)', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      background: barColor,
                      width: `${percent}%`,
                      transition: 'width 0.35s ease'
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
