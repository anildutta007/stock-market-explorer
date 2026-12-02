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
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Plain-English market guide"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-icon-badge">
              <BookOpen size={18} className="shrink-0" />
            </span>
            <div>
              <h2>Stock markets in 30 seconds</h2>
              <p className="muted-copy">No jargon — just the basics across the UK, US, and India.</p>
            </div>
          </div>
          <button
            type="button"
            className="round-icon-btn"
            onClick={onClose}
            aria-label="Close guide"
          >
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
              Think of an index like a basket of leading companies. The <strong>FTSE 100</strong>{' '}
              tracks the 100 biggest businesses in London, the <strong>S&amp;P 500</strong> tracks
              500 leaders in the US, and the <strong>NIFTY 50</strong> &amp;{' '}
              <strong>SENSEX</strong> track top companies in India.
            </p>
          </div>

          <div className="guide-item">
            <div className="guide-item-head">
              <Coins size={16} className="shrink-0" />
              <h3>How are prices quoted across countries?</h3>
            </div>
            <p>
              London quotes most shares in pence (<strong className="mono">570.2p = £5.70</strong>),
              US markets quote in dollars (<strong className="mono">$</strong>), and Indian markets
              quote in rupees (<strong className="mono">₹</strong>, with large company sizes shown
              in Crores / Lakh Crores).
            </p>
          </div>

          <div className="guide-item">
            <div className="guide-item-head">
              <Scale size={16} className="shrink-0" />
              <h3>What does “Size” &amp; Sector performance mean?</h3>
            </div>
            <p>
              <strong>Size</strong> (market capitalisation) is the total value of all a company’s
              shares combined. Grouping shares by <strong>sector</strong> shows whether sectors
              like Technology, Banking, or Healthcare are leading or lagging over your chosen
              timeframe.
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
