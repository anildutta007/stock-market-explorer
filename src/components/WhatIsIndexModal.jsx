import React, { useEffect } from 'react';
import { X, BookOpen, Coins, Scale, TrendingUp } from 'lucide-react';

export default function WhatIsIndexModal({ onClose }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Plain-English market guide">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-icon-badge">
              <BookOpen size={18} className="shrink-0" />
            </span>
            <div>
              <h2>UK stock markets in 30 seconds</h2>
              <p className="muted-copy">No jargon — just the basics you need to follow along.</p>
            </div>
          </div>
          <button type="button" className="round-icon-btn" onClick={onClose} aria-label="Close guide">
            <X size={18} className="shrink-0" />
          </button>
        </div>

        <div className="guide-grid">
          <div className="guide-item">
            <div className="guide-item-head">
              <TrendingUp size={16} className="shrink-0" />
              <h3>What is an index?</h3>
            </div>
            <p>
              Think of an index like a shopping basket of companies. The <strong>FTSE 100</strong>{' '}
              tracks the 100 biggest businesses on the London Stock Exchange; the{' '}
              <strong>FTSE 250</strong> tracks the next 250. When the index rises, those companies
              are worth more overall.
            </p>
          </div>

          <div className="guide-item">
            <div className="guide-item-head">
              <Coins size={16} className="shrink-0" />
              <h3>Why are UK share prices shown in pence (p)?</h3>
            </div>
            <p>
              The London Stock Exchange quotes most shares in pence rather than pounds. A share
              listed at <strong className="mono">570.2p</strong> simply costs{' '}
              <strong className="mono">£5.70</strong>. Tap any company to see its price in pounds
              too.
            </p>
          </div>

          <div className="guide-item">
            <div className="guide-item-head">
              <Scale size={16} className="shrink-0" />
              <h3>What does “Size” (market value) mean?</h3>
            </div>
            <p>
              Size — formally called <em>market capitalisation</em> — is the total value of all a
              company’s shares added together. It tells you how big the business is overall, not
              whether a single share is “cheap” or “expensive”.
            </p>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="primary-pill-btn" onClick={onClose}>
            Got it, take me back
          </button>
        </div>
      </div>
    </div>
  );
}
