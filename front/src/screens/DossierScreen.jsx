import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Avatar, Badge, Card, SectionTitle, Divider } from '../components/UIComponents'
import COLORS from '../styles/colors'
import { FONTS, SPACING, RADIUS } from '../styles/typography'
import { fetchFromBackend } from '../services/backendAdapter'

export default function DossierScreen() {
    const navigate    = useNavigate()
    const { rdv_id }  = useParams()

    const [rdv,          setRdv]          = useState(null)
    const [consultations, setConsultations] = useState([])
    const [loading,       setLoading]       = useState(true)

    useEffect(() => {
        const load = async () => {
            try {
                // Charger le RDV
                const rdvData = await fetchFromBackend(`/api/rendezvous/${rdv_id}/`)
                setRdv(rdvData.rendezvous)

                // Charger les consultations du patient
                const consultData = await fetchFromBackend(
                    `/api/consultations/patient/${rdvData.rendezvous.patientId}/`
                )
                setConsultations(consultData.consultations || [])

            } catch (err) {
                console.warn('Erreur chargement dossier', err)
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [rdv_id])

    if (loading) {
        return (
            <div style={styles.safe}>
                <p style={{ padding: 20, color: COLORS.textHint }}>Chargement...</p>
            </div>
        )
    }

    if (!rdv) {
        return (
            <div style={styles.safe}>
                <p style={{ padding: 20, color: COLORS.textHint }}>
                    Dossier introuvable. <button onClick={() => navigate(-1)}>Retour</button>
                </p>
            </div>
        )
    }

    const initiales = rdv.patientNom?.split(' ').map(n => n[0]).join('').toUpperCase() || 'P'

    return (
        <div style={styles.safe}>
            <div style={styles.header}>
                <button className="touchable" onClick={() => navigate(-1)} style={styles.backBtn}>
                    <span style={styles.backText}>← Retour</span>
                </button>
                <div style={styles.headerContent}>
                    <Avatar initiales={initiales} size={54} bgColor={COLORS.primaryMid} />
                    <div style={styles.headerInfo}>
                        <div style={styles.patientName}>{rdv.patientNom?.charAt(0).toUpperCase() + rdv.patientNom?.slice(1)}</div>
                        <div style={styles.patientMeta}>
                            RDV · {new Date(rdv.dateHeure).toLocaleString('fr-FR', {
                                dateStyle: 'medium', timeStyle: 'short'
                            })}
                        </div>
                        <div style={styles.badgesRow}>
                            <Badge
                                label={rdv.statut?.replace('_', ' ')}
                                type={rdv.statut === 'confirme' ? 'info' : 'warning'}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div style={styles.scroll}>

                {/* Infos RDV */}
                <Card style={styles.card}>
                    <SectionTitle title="Rendez-vous" />
                    {[
                        { label: 'Motif',   value: rdv.motif },
                        { label: 'Médecin', value: rdv.medecinNom?.replace(".", " ") || "N/A" },
                        { label: 'Statut',  value: rdv.statut?.replace("_", " ") },
                    ].map(({ label, value }, i) => (
                        <div key={i}>
                            <div style={styles.infoRow}>
                                <span style={styles.infoLabel}>{label}</span>
                                <span style={styles.infoValue}>{value}</span>
                            </div>
                            <Divider />
                        </div>
                    ))}
                </Card>

                {/* Historique consultations */}
                <Card style={styles.card}>
                    <SectionTitle title="Historique des consultations" />
                    {consultations.length === 0 && (
                        <p style={styles.emptyText}>Aucune consultation antérieure.</p>
                    )}
                    {consultations.map((consult, i) => (
                        <div key={consult.id}>
                            <div style={styles.timelineItem}>
                                <div style={{
                                    ...styles.timelineDot,
                                    backgroundColor: i === 0 ? COLORS.primary : COLORS.gray200
                                }} />
                                <div style={styles.timelineContent}>
                                    <div style={styles.timelineDate}>
                                        {new Date(consult.created_at).toLocaleDateString('fr-FR')}
                                    </div>
                                    <div style={styles.timelineText}>{consult.diagnostic}</div>
                                    <div style={styles.timelineSub}>
                                        {consult.notes} · {consult.medecinNom}
                                    </div>
                                </div>
                            </div>
                            {i < consultations.length - 1 && <Divider />}
                        </div>
                    ))}
                </Card>

                <button
                    className="touchable"
                    style={styles.ctaButton}
                    onClick={() => navigate(`/consultations/${rdv_id}`)}
                >
                    <span style={styles.ctaText}>🩺 Démarrer la consultation</span>
                </button>

                <div style={{ height: 90 }} />
            </div>
        </div>
    )
}

const styles = {
    safe:          { height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: COLORS.primary, overflow: 'hidden' },
    header:        { backgroundColor: COLORS.primary, padding: `${SPACING.md}px ${SPACING.xl}px ${SPACING.xl}px` },
    backBtn:       { marginBottom: SPACING.md },
    backText:      { color: COLORS.primaryAccent, fontSize: FONTS.base },
    headerContent: { display: 'flex', alignItems: 'flex-start', gap: SPACING.md },
    headerInfo:    { flex: 1 },
    patientName:   { color: COLORS.white, fontSize: FONTS.lg, fontWeight: 600, marginBottom: 3 },
    patientMeta:   { color: COLORS.primaryAccent, fontSize: FONTS.sm },
    badgesRow:     { display: 'flex', flexWrap: 'wrap', marginTop: 6 },
    scroll:        { flex: 1, overflowY: 'auto', backgroundColor: COLORS.bgPage, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: `${SPACING.lg}px ${SPACING.lg}px 0` },
    card:          { marginBottom: SPACING.md },
    infoRow:       { display: 'flex', justifyContent: 'space-between', padding: `${SPACING.sm}px 0` },
    infoLabel:     { fontSize: FONTS.sm, color: COLORS.textSecondary, fontWeight: 500 },
    infoValue:     { fontSize: FONTS.sm, color: COLORS.textPrimary, flex: 1, textAlign: 'right' },
    timelineItem:  { display: 'flex', gap: SPACING.md, padding: `${SPACING.sm}px 0` },
    timelineDot:   { width: 8, height: 8, borderRadius: 4, marginTop: 5, flexShrink: 0 },
    timelineContent: { flex: 1 },
    timelineDate:  { fontSize: FONTS.xs, color: COLORS.textHint },
    timelineText:  { fontSize: FONTS.base, color: COLORS.textPrimary, fontWeight: 500 },
    timelineSub:   { fontSize: FONTS.xs, color: COLORS.textSecondary, marginTop: 2 },
    emptyText:     { fontSize: FONTS.sm, color: COLORS.textHint, textAlign: 'center', padding: `${SPACING.lg}px 0` },
    ctaButton:     { width: '100%', backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: SPACING.lg, textAlign: 'center', marginBottom: SPACING.md },
    ctaText:       { color: COLORS.white, fontSize: FONTS.md, fontWeight: 600 },
}