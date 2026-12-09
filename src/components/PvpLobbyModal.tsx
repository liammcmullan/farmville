import React, { useEffect, useRef, useState } from 'react';
import { pvpClient } from '../engine/pvpClient';
import { FarmerConfig } from '../types/game';
import { OpenRoomSummary, PvpRoomState } from '../types/pvp';

interface PvpLobbyModalProps {
  farmer: FarmerConfig;
  onMatchStarted: (room: PvpRoomState, clientId: string) => void;
  onClose: () => void;
}

export const PvpLobbyModal: React.FC<PvpLobbyModalProps> = ({
  farmer,
  onMatchStarted,
  onClose,
}) => {
  const [statusText, setStatusText] = useState('Connecting to Harvest Rush server…');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [openRooms, setOpenRooms] = useState<OpenRoomSummary[]>([]);
  const [room, setRoom] = useState<PvpRoomState | null>(null);
  const [clientId, setClientId] = useState<string | null>(pvpClient.clientId);

  // Host settings
  const [farmerName, setFarmerName] = useState(farmer.name || 'Sunny');
  const [farmName, setFarmName] = useState(farmer.farmName || 'Sunny Acres');
  const [durationMinutes, setDurationMinutes] = useState<10 | 20 | 30>(30);
  const [pranksEnabled, setPranksEnabled] = useState(true);
  const [includeAiRival, setIncludeAiRival] = useState(true);
  const [joinCode, setJoinCode] = useState('');

  const onMatchStartedRef = useRef(onMatchStarted);
  useEffect(() => {
    onMatchStartedRef.current = onMatchStarted;
  }, [onMatchStarted]);

  useEffect(() => {
    let active = true;
    const unsub = pvpClient.subscribe((msg) => {
      if (!active) return;
      if (msg.type === 'welcome') {
        setClientId(msg.clientId);
        setStatusText('Connected · Host or join a Harvest Rush Farm-Off!');
      } else if (msg.type === 'rooms_list') {
        setOpenRooms(msg.rooms);
      } else if (msg.type === 'room_joined' || msg.type === 'room_update') {
        setErrorText(null);
        setRoom(msg.room);
      } else if (msg.type === 'match_started') {
        onMatchStartedRef.current(msg.room, pvpClient.clientId || '');
      } else if (msg.type === 'error') {
        setErrorText(msg.message);
      }
    });

    pvpClient
      .connect()
      .then(() => {
        if (!active) return;
        setClientId(pvpClient.clientId);
        setStatusText('Connected · Host or join a Harvest Rush Farm-Off!');
        pvpClient.send({ type: 'list_rooms' });
      })
      .catch((err) => {
        if (!active) return;
        setErrorText(err instanceof Error ? err.message : 'Unable to connect to PvP server.');
      });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleCreate = () => {
    setErrorText(null);
    pvpClient.send({
      type: 'create_room',
      farmerName: farmerName.trim() || 'Sunny',
      farmName: farmName.trim() || 'Sunny Acres',
      durationMinutes,
      pranksEnabled,
      includeAiRival,
    });
  };

  const handleJoin = (codeToJoin?: string) => {
    const code = (codeToJoin || joinCode).trim().toUpperCase();
    if (!code) return;
    setErrorText(null);
    pvpClient.send({
      type: 'join_room',
      code,
      farmerName: farmerName.trim() || 'Farmer',
      farmName: farmName.trim() || 'Meadow Farm',
    });
  };

  const handleStart = () => {
    pvpClient.send({ type: 'start_match' });
  };

  const handleCancel = () => {
    if (room) pvpClient.leaveRoom();
    onClose();
  };

  const isHost = Boolean(room && clientId && room.hostId === clientId);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 680 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>⚔️ Harvest Rush PvP</h2>
            <span
              style={{
                background: '#fef08a',
                color: '#713f12',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              Timed Profit Farm-Off
            </span>
          </div>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={handleCancel}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {errorText && (
            <div
              style={{
                background: '#fee2e2',
                color: '#991b1b',
                border: '2px solid #f87171',
                borderRadius: 12,
                padding: '8px 12px',
                marginBottom: 12,
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              ⚠️ {errorText}
            </div>
          )}

          {!room ? (
            <div>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--muted)', fontWeight: 700 }}>
                {statusText} Race against friends on your LAN (or an AI Rival!) to earn the highest{' '}
                <strong>Total Profit</strong> before time runs out — with shared market supply &amp;
                demand, contested ⚡ Gold Rush Orders, and optional 🐦‍⬛ Crow Pranks!
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                <div>
                  <label className="field-label">Your Farmer Name</label>
                  <input
                    className="text-input"
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    maxLength={18}
                  />
                </div>
                <div>
                  <label className="field-label">Your Farm Name</label>
                  <input
                    className="text-input"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    maxLength={24}
                  />
                </div>
              </div>

              <div className="crop-grid">
                {/* Host Panel */}
                <div className="crop-card">
                  <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>🏡 Host a Match</h3>

                  <div>
                    <label className="field-label">Match Time Limit</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {([10, 20, 30] as const).map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          className={`pill-btn ${durationMinutes === mins ? 'active' : ''}`}
                          style={{ flex: 1 }}
                          onClick={() => setDurationMinutes(mins)}
                        >
                          {mins} min
                        </button>
                      ))}
                    </div>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={pranksEnabled}
                      onChange={(e) => setPranksEnabled(e.target.checked)}
                    />
                    🐦‍⬛ Allow Crow Pranks (150 🪙 to send crows!)
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={includeAiRival}
                      onChange={(e) => setIncludeAiRival(e.target.checked)}
                    />
                    🤖 Include AI Rival (“Barnaby”) for solo/extra challenge
                  </label>

                  <button className="btn-primary" style={{ marginTop: 4 }} onClick={handleCreate}>
                    🚀 Create Room
                  </button>
                </div>

                {/* Join Panel */}
                <div className="crop-card">
                  <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>🔑 Join a Friend&apos;s Room</h3>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="text-input"
                      placeholder="4-letter code (e.g. CORN)"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      maxLength={4}
                    />
                    <button
                      className="btn-gold"
                      style={{ padding: '8px 14px', whiteSpace: 'nowrap' }}
                      disabled={joinCode.trim().length < 4}
                      onClick={() => handleJoin()}
                    >
                      Join
                    </button>
                  </div>

                  <div style={{ marginTop: 8 }}>
                    <label className="field-label">Open LAN Rooms</label>
                    {openRooms.length === 0 ? (
                      <div style={{ fontSize: 12, color: 'var(--muted)', fontStyle: 'italic' }}>
                        No open waiting rooms yet — host one on the left!
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gap: 6 }}>
                        {openRooms.map((r) => (
                          <button
                            key={r.code}
                            className="btn-wood"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '7px 10px',
                              fontSize: 12,
                            }}
                            onClick={() => handleJoin(r.code)}
                          >
                            <span>
                              <strong>{r.code}</strong> · {r.hostName} ({r.durationMinutes}m)
                            </span>
                            <span>{r.playerCount}p → Join</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div
                style={{
                  background: '#fefce8',
                  border: '3px solid #eab308',
                  borderRadius: 16,
                  padding: '14px 18px',
                  marginBottom: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#854d0e' }}>
                    SHARE THIS ROOM CODE ON YOUR LAN
                  </div>
                  <div className="font-display" style={{ fontSize: 34, letterSpacing: 6, color: '#4a2b13' }}>
                    {room.code}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 13, fontWeight: 800, color: 'var(--muted)' }}>
                  <div>⏱ {room.durationMinutes}-Minute Profit Rush</div>
                  <div>{room.pranksEnabled ? '🐦‍⬛ Crow Pranks: ON' : '🤝 Pure Economy (No Pranks)'}</div>
                </div>
              </div>

              <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>
                Farmers in Lobby ({room.players.length})
              </h3>
              <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className="crop-card"
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 14px',
                    }}
                  >
                    <strong>
                      {p.isAi ? '🤖' : '👨‍🌾'} {p.name}{' '}
                      <span style={{ color: 'var(--muted)', fontWeight: 700 }}>
                        ({p.farmName})
                      </span>
                    </strong>
                    <span className="cat-tag" style={{ background: '#dcfce7', color: '#166534' }}>
                      {p.isHost ? 'Host' : p.isAi ? 'AI Rival' : 'Ready'}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button
                  className="btn-wood"
                  onClick={() => {
                    pvpClient.leaveRoom();
                    setRoom(null);
                  }}
                >
                  ← Leave Room
                </button>
                {isHost ? (
                  <button className="btn-primary" style={{ minWidth: 200 }} onClick={handleStart}>
                    🌾 Start {room.durationMinutes}m Farm-Off!
                  </button>
                ) : (
                  <div style={{ fontWeight: 800, color: 'var(--muted)', alignSelf: 'center' }}>
                    Waiting for host to start the match…
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
