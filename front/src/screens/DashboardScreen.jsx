import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Badge, StatBox } from '../components/UIComponents'
import COLORS from '../styles/colors'
import { FONTS, SPACING, RADIUS } from '../styles/typography'
import { getUser } from '../utils/authStorage'
import { fetchAppointmentsByMedecin } from '../services/backendAdapter'

const QUICK_ROUTES = {
    Consultation: '/consultation',
    Bilan:        '/bilan',
    Prescription: '/prescription',
    Orientation:  '/orientation',
}

export default function DashboardScreen() {
    const navigate          = useNavigate()
    const user              = getUser()

    const [rendezvous, setRendezvous] = useState([])
    const [loading,    setLoading]    = useState(true)

    useEffect(() => {
        const loadRdv = async () => {
            try {
                const profil_id = user?.profil?.profil_id
                if (!profil_id) return

                const rdvs = await fetchAppointmentsByMedecin(profil_id)
                setRendezvous(rdvs || [])
            } catch (err) {
                console.warn('Erreur chargement RDV médecin', err)
            } finally {
                setLoading(false)
            }
        }
        loadRdv()
    }, [])

    // Patients du jour — RDV non annulés
    const patientsAujourdhui = rendezvous.filter(rdv =>
        rdv.statut !== 'annule' && rdv.statut !== 'termine'
    )

    const ouvrirDossier = (rdv) => {
        navigate(`/dossier/${rdv.id}`)
    }

    const statutColor = (statut) => ({
        'en_attente': COLORS.warning,
        'confirme':   COLORS.primaryMid,
        'termine':    COLORS.textHint,
    }[statut] || COLORS.textHint)

    const nomMedecin = user?.username || 'Médecin'
    const today      = new Date().toLocaleDateString('fr-FR', {
        weekday: 'long', day: 'numeric', month: 'long'
    })

    return (
        <div style={styles.safe}>
            <div style={styles.header}>
            <div style={styles.headerTop}>
                <h1 style={styles.logoText}>✚ SALAMACARE</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar
                        initiales={nomMedecin.slice(0, 2).toUpperCase()}
                        size={36}
                        bgColor={COLORS.primaryMid}
                    />
                    <button
                        className="touchable"
                        onClick={() => {
                            localStorage.clear()
                            navigate('/login')
                        }}
                        style={styles.logoutBtn}
                    >
                        Déconnexion
                    </button>
                </div>
            </div>
                <div style={styles.greeting}>Bonjour, Dr. {nomMedecin.replace(".", "  ")}</div>
                <div style={styles.headerSub}>
                    {today} · {patientsAujourdhui.length} patient{patientsAujourdhui.length > 1 ? 's' : ''} aujourd'hui
                </div>
            </div>

            <div style={styles.scroll} className="no-scrollbar">
                <div style={styles.statsRow}>
                    <StatBox
                        value={patientsAujourdhui.length}
                        label="Aujourd'hui"
                        color={COLORS.primary}
                    />
                    <StatBox
                        value={rendezvous.filter(r => r.statut === 'confirme').length}
                        label="Confirmés"
                        color={COLORS.primaryMid}
                    />
                    <StatBox
                        value={rendezvous.filter(r => r.statut === 'en_attente').length}
                        label="En attente"
                        color={COLORS.warning}
                    />
                </div>

                <div style={styles.sectionLabel}>PATIENTS DU JOUR</div>

                {loading && (
                    <div style={{ textAlign: 'center', padding: 20, color: COLORS.textHint }}>
                        Chargement...
                    </div>
                )}

                {!loading && patientsAujourdhui.length === 0 && (
                    <div style={{ textAlign: 'center', padding: 20, color: COLORS.textHint }}>
                        Aucun patient aujourd'hui
                    </div>
                )}

                {patientsAujourdhui.map((rdv) => (
                    <button
                        key={rdv.id}
                        className="touchable"
                        style={styles.patientCard}
                        onClick={() => ouvrirDossier(rdv)}
                    >
                        <Avatar
                            initiales={rdv.patientNom?.split(' ').map(n => n[0]).join('').toUpperCase() || 'P'}
                            size={46}
                            bgColor={COLORS.primaryLight}
                        />
                        <div style={styles.patientInfo}>
                            <div style={styles.patientName}>{rdv.patientNom?.charAt(0).toUpperCase() + rdv.patientNom?.slice(1)}</div>
                            <div style={styles.patientMeta}>
                                {new Date(rdv.dateHeure).toLocaleTimeString('fr-FR', {
                                    hour: '2-digit', minute: '2-digit'
                                })} · {rdv.motif}
                            </div>
                            <div style={styles.tagsRow}>
                                <Badge label={rdv.statut.replace('_', ' ')} type={rdv.statut === 'confirme' ? 'info' : 'warning'} />
                            </div>
                        </div>
                        <div style={{
                            ...styles.statutDot,
                            backgroundColor: statutColor(rdv.statut)
                        }} />
                    </button>
                ))}

                {/* <div style={{ ...styles.sectionLabel, marginTop: SPACING.lg }}>ACCÈS RAPIDE</div> */}
                {/* <div style={styles.quickGrid}>
                    {[
                        { label: 'Consultation', icon: '🩺', screen: 'Consultation', color: COLORS.infoLight },
                        { label: 'Bilan',        icon: '🧪', screen: 'Bilan',        color: '#EAF3DE' },
                        { label: 'Prescription', icon: '💊', screen: 'Prescription', color: COLORS.warningLight },
                        { label: 'Orientation',  icon: '↗',  screen: 'Orientation',  color: COLORS.dangerLight },
                    ].map((item) => (
                        <button
                            key={item.label}
                            className="touchable"
                            style={{ ...styles.quickItem, backgroundColor: item.color }}
                            onClick={() => navigate(QUICK_ROUTES[item.screen])}
                        >
                            <span style={styles.quickIcon}>{item.icon}</span>
                            <span style={styles.quickLabel}>{item.label}</span>
                        </button>
                    ))}
                </div> */}

                <div style={{ height: 90 }} />
            </div>
        </div>
    )
}

const styles = {
    safe:        { height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: COLORS.primary, overflow: 'hidden' },
    header:      { backgroundColor: COLORS.primary, padding: `${SPACING.lg}px ${SPACING.xl}px ${SPACING.xl}px` },
    headerTop:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
    logoText:    { color: COLORS.primaryAccent, fontWeight: 600, letterSpacing: 0.5 },
    greeting:    { color: COLORS.white, fontSize: FONTS.xl, fontWeight: 600, marginBottom: 4 },
    headerSub:   { color: COLORS.primaryAccent, fontSize: FONTS.sm },
    scroll:      { flex: 1, overflowY: 'auto', backgroundColor: COLORS.bgPage, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, paddingTop: SPACING.lg },
    statsRow:    { display: 'flex', padding: `0 ${SPACING.lg}px`, gap: 8, marginBottom: SPACING.md },
    sectionLabel:{ fontSize: FONTS.xs, fontWeight: 600, color: COLORS.primaryMid, letterSpacing: 0.8, padding: `0 ${SPACING.xl}px`, marginBottom: SPACING.sm },
    patientCard: { display: 'flex', alignItems: 'flex-start', backgroundColor: COLORS.bgCard, margin: `0 ${SPACING.lg}px ${SPACING.sm}px`, borderRadius: RADIUS.lg, padding: SPACING.md, border: `0.5px solid ${COLORS.border}`, gap: SPACING.md },
    patientInfo: { flex: 1 },
    patientName: { fontSize: FONTS.md, fontWeight: 600, color: COLORS.textPrimary, marginBottom: 3 },
    patientMeta: { fontSize: FONTS.sm, color: COLORS.textHint },
    tagsRow:     { display: 'flex', flexWrap: 'wrap', marginTop: 4 },
    statutDot:   { width: 8, height: 8, borderRadius: 4, marginTop: 6, flexShrink: 0 },
    quickGrid:   { display: 'flex', flexWrap: 'wrap', padding: `0 ${SPACING.lg}px`, gap: SPACING.sm },
    quickItem:   { width: '30%', borderRadius: RADIUS.lg, padding: SPACING.md, display: 'flex', flexDirection: 'column', alignItems: 'center', border: `0.5px solid ${COLORS.border}` },
    quickIcon:   { fontSize: 22, marginBottom: 6 },
    quickLabel:  { fontSize: FONTS.xs, fontWeight: 600, color: COLORS.textPrimary, textAlign: 'center' },
    logoutBtn: { background: 'none', border: `1px solid ${COLORS.primaryAccent}`, borderRadius: RADIUS.md, color: COLORS.white, fontSize: FONTS.l, fontWeight: 600, cursor: 'pointer', padding: '6px 12px' },
}