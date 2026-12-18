import { useEffect, useRef, useState } from 'react';
import { createSocket } from '../lib/socket';

const EMERGENCY_TYPES = [
    { id: 'FIRE', emoji: '🔥', label: 'Fire', color: '#ff6633' },
    { id: 'TRAPPED', emoji: '🚧', label: 'Trapped', color: '#ffaa00' },
    { id: 'MEDICAL', emoji: '🩺', label: 'Medical', color: '#ff3366' },
    { id: 'FLOOD', emoji: '🌊', label: 'Flood', color: '#0088ff' },
];

export default function MobileApp() {
    const [connected, setConnected] = useState(false);
    const [selectedType, setSelectedType] = useState('SOS');
    const [status, setStatus] = useState('idle'); // idle | sending | sent | error
    const [hopCount, setHopCount] = useState(0);
    const [peerCount, setPeerCount] = useState(0);
    const [lastEvent, setLastEvent] = useState(null);
    const [assignedHospital, setAssignedHospital] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const socketRef = useRef(null);
    const resetTimerRef = useRef(null);

    useEffect(() => {
        const socket = createSocket();
        socketRef.current = socket;

        // Return the button to idle after a delay; a newer result replaces any pending reset.
        const resetToIdleAfter = (ms) => {
            clearTimeout(resetTimerRef.current);
            resetTimerRef.current = setTimeout(() => setStatus('idle'), ms);
        };

        socket.on('connect', () => {
            setConnected(true);
            setPeerCount(Math.floor(Math.random() * 8) + 3); // simulated nearby peers
        });

        socket.on('matrix_sync', ({ nodes }) => {
            setPeerCount(Math.min(nodes.length, Math.floor(Math.random() * 8) + 3));
        });

        socket.on('mesh_trace', ({ trace, type, timestamp, targetHospital }) => {
            setHopCount(Math.max(trace.length - 1, 0));
            setStatus('sent');
            setAssignedHospital(targetHospital || null);
            setLastEvent({ type, hops: Math.max(trace.length - 1, 0), time: new Date(timestamp).toLocaleTimeString() });
            resetToIdleAfter(4000);
        });

        // Sent only to this socket when the backend rejects a trigger_sos payload.
        socket.on('sos_error', ({ message } = {}) => {
            setErrorMessage(message || 'Signal rejected');
            setStatus('error');
            resetToIdleAfter(3000);
        });

        socket.on('disconnect', () => {
            setConnected(false);
            // A broadcast in flight will never be answered on this connection.
            setStatus((s) => (s === 'sending' ? 'idle' : s));
        });

        return () => {
            clearTimeout(resetTimerRef.current);
            socket.off(); // drop listeners first so disconnect doesn't set state after unmount
            socket.disconnect();
            socketRef.current = null;
        };
    }, []);

    const triggerSOS = () => {
        const socket = socketRef.current;
        if (!socket || !connected || status === 'sending') return;
        clearTimeout(resetTimerRef.current);
        setStatus('sending');
        setHopCount(0);

        // Use a simulated lat/lng near KL for demo purposes
        const originLat = 3.139 + (Math.random() - 0.5) * 0.05;
        const originLng = 101.6869 + (Math.random() - 0.5) * 0.05;

        socket.emit('trigger_sos', {
            lat: originLat,
            lng: originLng,
            type: selectedType,
        });
    };

    const isSending = status === 'sending';
    const isSent = status === 'sent';
    const isError = status === 'error';

    return (
        <div className="phone-screen">
            <div className="phone-content" style={styles.root}>
                {/* Scanline overlay for atmosphere */}
                <div style={styles.scanline} />

                {/* ── Status Bar ── */}
                <div style={styles.statusBar}>
                    <div style={styles.appName}>⬡ MESHGUARD</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ ...styles.connDot, background: connected ? '#00ff88' : '#ffaa00' }} />
                        <span style={styles.connText}>
                            {connected ? `${peerCount} peers` : 'Connecting...'}
                        </span>
                    </div>
                </div>

                {/* ── Header Info ── */}
                <div className="phone-header" style={styles.header}>
                    <div style={styles.modeLabel}>OFFLINE MESH MODE</div>
                    <h1 className="phone-title" style={styles.title}>Emergency <br />Broadcast</h1>
                    <p className="phone-subtitle" style={styles.subtitle}>
                        Your signal will hop through nearby devices to reach First Responders — no towers needed.
                    </p>
                </div>

                {/* ── Emergency Type Selector ── */}
                <div className="phone-types" data-tour="phone-types">
                    {EMERGENCY_TYPES.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            className="phone-type"
                            aria-pressed={selectedType === t.id}
                            style={{
                                ...styles.typeBtn,
                                border: selectedType === t.id
                                    ? `2px solid ${t.color}`
                                    : '2px solid rgba(255,255,255,0.08)',
                                background: selectedType === t.id
                                    ? `${t.color}22`
                                    : 'rgba(255,255,255,0.04)',
                            }}
                            onClick={() => setSelectedType(t.id)}
                        >
                            <div style={styles.typeEmoji}>{t.emoji}</div>
                            <div style={{ ...styles.typeLabel, color: selectedType === t.id ? t.color : '#7a9fc2' }}>
                                {t.label}
                            </div>
                        </button>
                    ))}
                </div>

                {/* ── SOS Button ── */}
                <div className="phone-sos-wrap" style={styles.btnWrapper}>
                    <button
                        id="sos-button"
                        className="phone-sos"
                        data-tour="phone-sos"
                        type="button"
                        aria-label={`Broadcast ${selectedType} emergency signal`}
                        style={{
                            ...styles.sosBtn,
                            animation: isSending
                                ? 'sos-btn-pulse 0.8s infinite'
                                : isSent
                                    ? 'none'
                                    : 'sos-btn-pulse 2.5s infinite',
                            background: isSent
                                ? 'radial-gradient(circle, #002200, #000)'
                                : 'radial-gradient(circle, #330011, #000)',
                            border: isSent ? '3px solid #00ff88' : '3px solid #ff3366',
                            cursor: isSending ? 'wait' : 'pointer',
                            transform: isSending ? 'scale(0.96)' : 'scale(1)',
                        }}
                        onClick={triggerSOS}
                        disabled={isSending || !connected}
                    >
                        <div style={styles.sosBtnInner}>
                            {isSending ? (
                                <>
                                    <div style={styles.sosIcon}>📡</div>
                                    <div style={styles.sosLabel}>BROADCASTING</div>
                                    <div style={styles.sosSubLabel}>Routing through mesh...</div>
                                </>
                            ) : isSent ? (
                                <>
                                    <div style={styles.sosIcon}>✅</div>
                                    <div style={{ ...styles.sosLabel, color: '#00ff88' }}>DELIVERED</div>
                                    <div style={styles.sosSubLabel}>{hopCount} hops to responder</div>
                                </>
                            ) : isError ? (
                                <>
                                    <div style={styles.sosIcon}>⚠️</div>
                                    <div style={{ ...styles.sosLabel, color: '#ffaa00' }}>NOT SENT</div>
                                    <div style={{ ...styles.sosSubLabel, maxWidth: '150px', textAlign: 'center' }}>{errorMessage}</div>
                                </>
                            ) : (
                                <>
                                    <div style={styles.sosIcon}>🆘</div>
                                    <div style={styles.sosLabel}>{selectedType}</div>
                                    <div style={styles.sosSubLabel}>Tap to broadcast</div>
                                </>
                            )}
                        </div>
                    </button>
                </div>

                {/* ── Last Event Card ── */}
                {lastEvent && (
                    <div style={styles.eventCard} data-tour="phone-result">
                        <div style={styles.eventTitle}>✔ Last Signal Delivered</div>
                        <div style={styles.eventRow}>
                            <span style={{ color: 'var(--text-muted)' }}>Type</span>
                            <span style={{ color: '#00ffcc' }}>{lastEvent.type}</span>
                        </div>
                        <div style={styles.eventRow}>
                            <span style={{ color: 'var(--text-muted)' }}>Hops</span>
                            <span style={{ color: '#00ffcc' }}>{lastEvent.hops}</span>
                        </div>
                        <div style={styles.eventRow}>
                            <span style={{ color: 'var(--text-muted)' }}>Time</span>
                            <span style={{ color: '#00ffcc' }}>{lastEvent.time}</span>
                        </div>
                        {assignedHospital && (
                            <div style={{ ...styles.eventRow, flexDirection: 'column', gap: '2px', marginTop: '4px', paddingTop: '8px', borderTop: '1px solid rgba(0,255,136,0.15)' }}>
                                <span style={{ color: 'var(--text-muted)', fontSize: '10px', letterSpacing: '1px' }}>ASSIGNED FACILITY</span>
                                <span style={{ color: '#00ff88', fontSize: '11px', lineHeight: 1.4 }}>🏥 {assignedHospital.label}</span>
                                <span style={{ color: assignedHospital.status === 'CRITICAL' ? '#ff3366' : assignedHospital.status === 'WARNING' ? '#ffc107' : '#00ff88', fontSize: '10px', fontWeight: 700 }}>● {assignedHospital.status}</span>
                            </div>
                        )}
                    </div>
                )}

                {/* ── Footer ── */}
                <div style={styles.footer}>
                    <span>No internet · No towers · No limits</span>
                </div>
            </div>
        </div>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = {
    root: {
        background: 'linear-gradient(180deg, #020812 0%, #050f1e 60%, #02060e 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        fontFamily: 'Inter, sans-serif',
    },
    scanline: {
        position: 'absolute',
        inset: 0,
        background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,170,255,0.007) 2px, rgba(0,170,255,0.007) 4px)',
        pointerEvents: 'none',
        zIndex: 10,
    },
    statusBar: {
        width: '100%',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 24px 10px',
        borderBottom: '1px solid rgba(0,170,255,0.1)',
    },
    appName: {
        fontSize: '13px',
        fontWeight: 900,
        letterSpacing: '4px',
        background: 'linear-gradient(90deg, #00aaff, #00ffcc)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
    },
    connDot: {
        width: '8px', height: '8px', borderRadius: '50%',
        boxShadow: '0 0 6px currentColor',
    },
    connText: { fontSize: '11px', color: '#7a9fc2', fontFamily: 'JetBrains Mono' },
    header: { width: '100%', textAlign: 'center' },
    modeLabel: {
        fontSize: '10px', letterSpacing: '3px', color: '#00ffcc',
        marginBottom: '10px', fontFamily: 'JetBrains Mono',
    },
    title: {
        fontWeight: 900, lineHeight: 1.15,
        background: 'linear-gradient(135deg, #ffffff 0%, #7ab8ff 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
    },
    subtitle: {
        fontSize: '13px', color: '#7a9fc2', lineHeight: 1.7,
        maxWidth: '280px', margin: '0 auto',
    },
    typeBtn: {
        borderRadius: '12px',
        cursor: 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
        transition: 'all 0.2s ease',
        outline: 'none',
    },
    typeEmoji: { fontSize: '24px' },
    typeLabel: { fontSize: '12px', fontWeight: 600, letterSpacing: '1px' },
    btnWrapper: {
        display: 'flex', justifyContent: 'center', alignItems: 'center',
    },
    sosBtn: {
        borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'transform 0.15s, border 0.3s',
        outline: 'none',
    },
    sosBtnInner: {
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: '6px',
    },
    sosIcon: { fontSize: '40px', lineHeight: 1 },
    sosLabel: {
        fontSize: '16px', fontWeight: 900, letterSpacing: '3px', color: '#ff3366',
    },
    sosSubLabel: { fontSize: '11px', color: '#7a9fc2', letterSpacing: '1px' },
    eventCard: {
        width: 'calc(100% - 48px)', maxWidth: '332px',
        background: 'rgba(0,255,136,0.05)',
        border: '1px solid rgba(0,255,136,0.2)',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex', flexDirection: 'column', gap: '8px',
        animation: 'fade-up 0.35s ease',
        backdropFilter: 'blur(10px)',
    },
    eventTitle: { fontSize: '12px', fontWeight: 700, color: '#00ff88', letterSpacing: '1px', marginBottom: '4px' },
    eventRow: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'JetBrains Mono' },
    footer: {
        marginTop: 'auto', paddingTop: '16px',
        fontSize: '11px', color: '#3d5a7a', letterSpacing: '2px',
        fontFamily: 'JetBrains Mono',
    },
};
