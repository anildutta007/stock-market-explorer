import React from 'react';
import ChangeBadge from './ChangeBadge.jsx';

const TAB_LABELS = {
  FTSE100: 'FTSE 100',
  FTSE250: 'FTSE 250',
  FTSE350: 'FTSE 350',
  FTSESMALL: 'SmallCap',
  FTSEALL: 'All-Share',
  FTSEAIM: 'AIM'
};

export default function IndexTabs({ indices = [], selectedIndexId, onSelectIndex, loading }) {
  if (loading && indices.length === 0) {
    return (
      <div className="index-tabs-strip" aria-label="UK Market Indices">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="index-tab skeleton-pill" />
        ))}
      </div>
    );
  }

  return (
    <div className="index-tabs-strip" role="tablist" aria-label="Choose a UK stock market index">
      {indices.map((idx) => {
        const active = idx.id === selectedIndexId;
        const label = TAB_LABELS[idx.id] || idx.shortName || idx.name;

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
