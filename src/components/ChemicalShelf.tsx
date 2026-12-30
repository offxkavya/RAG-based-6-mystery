import React, { useState } from 'react';
import { CHEMICAL_DATABASE } from '../services/chemicalDb';
import { Search, X } from 'lucide-react';

interface ChemicalShelfProps {
  onSelectChemical: (chemId: string) => void;
  selectedChemicalId: string | null;
}

type CategoryType = 'all' | 'cation_salt' | 'anion_salt' | 'acid_base' | 'reagent_indicator' | 'organic';

function swatchColor(raw: string): string {
  const n = raw.trim().toLowerCase();
  if (
    n === '#ffffff' ||
    n === '#f8fafc' ||
    n.startsWith('rgba(255, 255, 255') ||
    n.startsWith('rgba(240, 240, 250') ||
    n.startsWith('rgba(230, 230, 240') ||
    n.startsWith('rgba(240, 240, 240')
  ) {
    return '#cfd6d2';
  }
  return raw;
}

export const ChemicalShelf: React.FC<ChemicalShelfProps> = ({
  onSelectChemical,
  selectedChemicalId
}) => {
  const [activeCategory, setActiveCategory] = useState<CategoryType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categories: { label: string; value: CategoryType }[] = [
    { label: 'All', value: 'all' },
    { label: 'Cations', value: 'cation_salt' },
    { label: 'Anions', value: 'anion_salt' },
    { label: 'Acids/Bases', value: 'acid_base' },
    { label: 'Reagents', value: 'reagent_indicator' },
    { label: 'Organic', value: 'organic' }
  ];

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredChemicals = Object.values(CHEMICAL_DATABASE).filter(chem => {
    const matchesCategory =
      activeCategory === 'all' ||
      (activeCategory === 'cation_salt' && chem.category === 'cation_salt') ||
      (activeCategory === 'anion_salt' && chem.category === 'anion_salt') ||
      (activeCategory === 'acid_base' && (chem.category === 'acid' || chem.category === 'base')) ||
      (activeCategory === 'reagent_indicator' && (chem.category === 'reagent' || chem.category === 'indicator')) ||
      (activeCategory === 'organic' && chem.category === 'organic');

    if (!matchesCategory) return false;
    if (!normalizedSearch) return true;

    return (
      chem.name.toLowerCase().includes(normalizedSearch) ||
      chem.formula.toLowerCase().includes(normalizedSearch) ||
      chem.synonyms.some(s => s.toLowerCase().includes(normalizedSearch))
    );
  });

  return (
    <aside
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '16px 14px 12px',
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-subtle)',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '12px' }}>
        <h2 className="section-label">Reagent Shelf</h2>
        <span style={{ fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text-faint)' }}>
          {filteredChemicals.length} items
        </span>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: '10px' }}>
        <Search
          size={13}
          style={{
            position: 'absolute',
            left: '9px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
            pointerEvents: 'none'
          }}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter by name or formula"
          aria-label="Search reagents"
          style={{ width: '100%', padding: '6px 26px 6px 28px', fontSize: '12px' }}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            style={{
              position: 'absolute',
              right: '4px',
              top: '50%',
              transform: 'translateY(-50%)',
              padding: '2px',
              background: 'transparent',
              color: 'var(--text-muted)'
            }}
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Category Underline Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '2px',
          flexWrap: 'wrap',
          marginBottom: '10px',
          paddingBottom: '8px',
          borderBottom: '1px solid var(--border-subtle)'
        }}
      >
        {categories.map(cat => {
          const active = activeCategory === cat.value;
          return (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              style={{
                padding: '3px 6px',
                fontSize: '11px',
                fontWeight: active ? 600 : 400,
                borderRadius: '2px',
                background: active ? 'var(--bg-subtle)' : 'transparent',
                border: 'none',
                borderBottom: active ? '1.5px solid var(--accent)' : '1.5px solid transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)'
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Reagent List */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1px',
          paddingRight: '2px'
        }}
      >
        {filteredChemicals.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', padding: '28px 8px' }}>
            No matches for &ldquo;{searchQuery}&rdquo;
          </div>
        ) : filteredChemicals.map(chem => {
          const isSelected = selectedChemicalId === chem.id;
          const isHighHazard = chem.safetyFlags.includes('toxic') || chem.safetyFlags.includes('carcinogen');
          const isMidHazard = chem.safetyFlags.includes('corrosive') || chem.safetyFlags.includes('flammable') || chem.safetyFlags.includes('oxidizer');
          const tooltip = chem.hazardsDescription
            ? `${chem.description} — Caution: ${chem.hazardsDescription}`
            : chem.description;

          return (
            <div
              key={chem.id}
              role="button"
              tabIndex={0}
              title={tooltip}
              aria-pressed={isSelected}
              onClick={() => onSelectChemical(chem.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectChemical(chem.id);
                }
              }}
              style={{
                padding: '7px 8px 7px 9px',
                borderRadius: '3px',
                background: isSelected ? 'var(--bg-subtle)' : 'transparent',
                borderLeft: isSelected ? '2px solid var(--accent)' : '2px solid transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '9px',
                transition: 'background-color 0.1s ease'
              }}
              onMouseEnter={(e) => {
                if (!isSelected) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
              }}
              onMouseLeave={(e) => {
                if (!isSelected) e.currentTarget.style.background = 'transparent';
              }}
            >
              {/* Small square reagent swatch */}
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '2px',
                  background: swatchColor(chem.color),
                  border: '1px solid rgba(232, 230, 223, 0.25)',
                  flexShrink: 0
                }}
              />

              {/* Label */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '12.5px',
                    fontWeight: isSelected ? 600 : 400,
                    color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {chem.name}
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <code style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                    {chem.formula}
                  </code>
                  <span style={{ fontSize: '10px', color: 'var(--text-faint)' }}>
                    {chem.state}
                  </span>
                </div>
              </div>

              {/* Quiet hazard dot */}
              {(isHighHazard || isMidHazard) && (
                <span
                  title={chem.hazardsDescription || (isHighHazard ? 'Toxic' : 'Corrosive / reactive')}
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: isHighHazard ? 'var(--danger)' : 'var(--warning)',
                    flexShrink: 0
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Tiny Legend */}
      <div
        style={{
          marginTop: '8px',
          paddingTop: '8px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          gap: '12px',
          fontSize: '10px',
          fontFamily: 'var(--mono)',
          color: 'var(--text-muted)'
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span className="status-dot" style={{ background: 'var(--danger)' }} /> toxic
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span className="status-dot" style={{ background: 'var(--warning)' }} /> corrosive
        </span>
      </div>
    </aside>
  );
};
