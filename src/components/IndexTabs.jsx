import React from 'react';
import ChangeBadge from './ChangeBadge.jsx';

export default function IndexTabs({ indices = [], selectedIndexId, onSelectIndex, loading }) {
  if (loading && indices.length === 0) {
    return (
      <div className="index-tabs-strip" aria-label="Market Indices">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="index-tab skeleton-pill" />
        ))}
      </div>
    );
  }

  return (
    <div className="index-tabs-strip" role="tablist" aria-label="Choose a stock market index">
      {indices.map((idx) => {
        const active = idx.id === selectedIndexId;
        const label = idx.shortName || idx.name;

        return (
          <button
            key={idx.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`index-tab ${active ? 'active' : ''}`}
            onClick={() => onSelectIndex(idx.id)}
          >
            <span className="index-tab-name">{label}</span>
            <ChangeBadge
              value={idx.changePercent}
              size="sm"
              className={active ? 'on-primary' : ''}
            />
          </button>
        );
      })}
    </div>
  );
}
