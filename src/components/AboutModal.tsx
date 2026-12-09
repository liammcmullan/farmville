import React from 'react';

interface AboutModalProps {
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ margin: 0, fontSize: 20 }}>🌻 About Sunny Acres</h2>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <p style={{ marginTop: 4, fontSize: 15, color: 'var(--muted)', fontWeight: 700 }}>
            A cozy isometric farming game inspired by classic FarmVille. Customize your farmer,
            plow a sprawling meadow, grow vegetables &amp; fruits through every stage, harvest, and
            build your dream farm!
          </p>

          <div
            style={{
              background: '#fffdf7',
              border: '2px solid #dcc7a1',
              borderRadius: 16,
              padding: 14,
              margin: '16px 0',
              display: 'grid',
              gap: 8,
              textAlign: 'left',
              fontSize: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted)', fontWeight: 700 }}>Version</span>
              <strong>v{__APP_VERSION__}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted)', fontWeight: 700 }}>Build Date</span>
              <strong>{__BUILD_DATE__}</strong>
            </div>
          </div>

          <div
            style={{
              display: 'inline-block',
              background: '#dcfce7',
              color: '#166534',
              border: '2px solid #86efac',
              borderRadius: 999,
              padding: '6px 16px',
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            🏡 A Liam&apos;s HomeLab App
          </div>

          <div style={{ marginTop: 20 }}>
            <button className="btn-primary" style={{ width: '100%' }} onClick={onClose}>
              Back to Farm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
