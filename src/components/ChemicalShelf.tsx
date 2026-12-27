import React, { useState } from 'react';
import { CHEMICAL_DATABASE } from '../services/chemicalDb';
import { FlaskConical, ShieldAlert, Search, X } from 'lucide-react';

interface ChemicalShelfProps {
  onSelectChemical: (chemId: string) => void;
  selectedChemicalId: string | null;
}

type CategoryType = 'all' | 'cation_salt' | 'anion_salt' | 'acid_base' | 'reagent_indicator' | 'organic';

function swatchColor(raw: string): string {
  const n = raw.trim().toLowerCase();
  if (n === '#ffffff' || n === '#f8fafc' || n.startsWith('rgba(255, 255, 255') || n.startsWith('rgba(240, 240, 250') || n.startsWith('rgba(230, 230, 240') || n.startsWith('rgba(240, 240, 240')) {
    return '#e2e8f0';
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
    { label: 'Acids & Bases', value: 'acid_base' },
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
        padding: '16px',
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-subtle)',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FlaskConical size={18} style={{ color: 'var(--primary)' }} />
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>Reagents</h2>
        </div>
        <span
          style={{
            fontSize: '11px',
            fontWeight: 500,
            fontFamily: 'var(--mono)',
            color: 'var(--text-muted)',
            background: 'var(--bg-subtle)',
            padding: '1px 7px',
            borderRadius: '999px'
          }}
        >
          {filteredChemicals.length}
        </span>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: '10px' }}>
        <Search
          size={14}
          style={{
            position: 'absolute',
            left: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#9ca3af',
            pointerEvents: 'none'
          }}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search name or formula..."
          aria-label="Search reagents"
          style={{ width: '100%', padding: '7px 28px 7px 31px', fontSize: '12.5px', background: 'var(--bg-main)' }}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            style={{
              position: 'absolute',
              right: '6px',
              top: '50%',
              transform: 'translateY(-50%)',
              padding: '2px',
              background: 'transparent',
              color: 'var(--text-muted)'
            }}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div
        style={{
          display: 'flex',
          gap: '4px',
          flexWrap: 'wrap',
          marginBottom: '12px',
          paddingBottom: '12px',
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
                padding: '4px 9px',
                fontSize: '11.5px',
                fontWeight: active ? 600 : 500,
                borderRadius: '6px',
                background: active ? 'var(--primary-tint)' : 'transparent',
                border: `1px solid ${active ? 'var(--primary-border)' : 'transparent'}`,
                color: active ? 'var(--primary)' : 'var(--text-secondary)'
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
          gap: '4px',
          paddingRight: '2px'
        }}
      >
        {filteredChemicals.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px', padding: '28px 8px' }}>
            No reagents match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : filteredChemicals.map(chem => {
          const isSelected = selectedChemicalId === chem.id;
          const tooltip = chem.hazardsDescription
            ? `${chem.description} — Caution: ${chem.hazardsDescription}`
            : chem.description;
          const dotColor = swatchColor(chem.color);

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
                padding: '9px 10px',
                borderRadius: '7px',
                background: isSelected ? 'var(--primary-tint)' : 'transparent',
                border: `1px solid ${isSelected ? 'var(--primary-border)' : 'transparent'}`,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                transition: 'background-color 0.12s ease, border-color 0.12s ease'
              }}
              onMouseEnter={(e) => {
                if (!isSelected) e.currentTarget.style.background = 'var(--bg-subtle)';
              }}
              onMouseLeave={(e) => {
                if (!isSelected) e.currentTarget.style.background = 'transparent';
              }}
            >
              {/* Flat color swatch */}
              <span
                style={{
                  width: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  background: dotColor,
                  border: '1px solid rgba(237, 243, 239, 0.25)',
                  flexShrink: 0
                }}
              />

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: isSelected ? 600 : 500,
                    color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {chem.name}
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '1px' }}>
                  <code style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {chem.formula}
                  </code>
                  <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {chem.state}
                  </span>
                </div>
              </div>

              {/* Hazard Icons */}
              {chem.safetyFlags.length > 0 && (
                <div style={{ display: 'flex', gap: '3px', flexShrink: 0 }}>
                  {(chem.safetyFlags.includes('toxic') || chem.safetyFlags.includes('carcinogen')) && (
                    <span title={chem.hazardsDescription || 'Toxic / Hazardous Substance'}>
                      <ShieldAlert size={13} style={{ color: 'var(--danger)' }} />
                    </span>
                  )}
                  {(chem.safetyFlags.includes('corrosive') || chem.safetyFlags.includes('flammable') || chem.safetyFlags.includes('oxidizer')) && (
                    <span title={chem.hazardsDescription || 'Corrosive / Reactive Substance'}>
                      <ShieldAlert size={13} style={{ color: 'var(--warning)' }} />
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
