import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, SectionTitle, InputField, PrimaryButton } from '../components/UIComponents'
import COLORS from '../styles/colors'
import { FONTS, SPACING, RADIUS } from '../styles/typography'
import { fetchFromBackend } from '../services/backendAdapter'
import { getToken } from '../utils/authStorage'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

export default function ConsultationScreen() {
    const navigate     = useNavigate()
    const { rdv_id }   = useParams()  // ← récupère l'id depuis l'URL

    const [consultation, setConsultation] = useState({
        motif:          '',
        anamnese:       '',
        ta:             '',
        fc:             '',
        temperature:    '',
        spo2:           '',
        fr:             '',
        glycemie:       '',
        examenClinique: '',
        diagnostic:     '',
    })
    const [loading, setLoading] = useState(false)
    const [erreur,  setErreur]  = useState('')

    const update = (key, val) => setConsultation(prev => ({ ...prev, [key]: val }))

    const enregistrer = async () => {
        if (!consultation.motif.trim()) {
            window.alert('Champ requis : veuillez saisir le motif de consultation.')
            return
        }
        if (!consultation.diagnostic.trim()) {
            window.alert('Champ requis : veuillez saisir le diagnostic.')
            return
        }
        if (!rdv_id) {
            window.alert('Aucun rendez-vous associé.')
            return
        }

        setLoading(true)
        setErreur('')

        try {
            const response = await fetch(`${BASE_URL}/api/consultations/`, {
                method:  'POST',
                headers: {
                    'Content-Type':  'application/json',
                    'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify({
                      rdv_id:     parseInt(rdv_id),

                      // diagnostic → motif + diagnostic retenu
                      diagnostic: [
                          consultation.motif       ? `Motif: ${consultation.motif}`             : '',
                          consultation.anamnese    ? `Anamnèse: ${consultation.anamnese}`       : '',
                          consultation.diagnostic  ? `Diagnostic: ${consultation.diagnostic}`   : '',
                      ].filter(Boolean).join('\n'),

                      // traitement → examen clinique
                      traitement: consultation.examenClinique || '',

                      // notes → constantes vitales
                      notes: [
                          consultation.ta          ? `TA: ${consultation.ta} mmHg`            : '',
                          consultation.fc          ? `FC: ${consultation.fc} bpm`             : '',
                          consultation.temperature ? `Température: ${consultation.temperature}°C` : '',
                          consultation.spo2        ? `SpO2: ${consultation.spo2}%`            : '',
                          consultation.fr          ? `FR: ${consultation.fr} c/min`           : '',
                          consultation.glycemie    ? `Glycémie: ${consultation.glycemie}`     : '',
                      ].filter(Boolean).join(' | ')
                  })
            })

            if (!response.ok) {
                const err = await response.json()
                throw new Error(JSON.stringify(err))
            }

            if (window.confirm('Consultation enregistrée avec succès.\n\nContinuer vers le bilan ?')) {
                navigate(`/bilan/${rdv_id}`)
            } else {
                navigate(-1)
            }

        } catch (err) {
            setErreur('Erreur lors de l\'enregistrement')
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const taStatus = () => {
        if (!consultation.ta) return null
        const parts = consultation.ta.split('/')
        if (parts.length !== 2) return null
        const sys = parseInt(parts[0])
        if (sys >= 180) return COLORS.danger
        if (sys >= 140) return COLORS.warning
        if (sys >= 120) return COLORS.info
        return COLORS.success
    }

    return (
        <div style={styles.safe}>
            <div style={styles.header}>
                <button className="touchable" onClick={() => navigate(-1)} style={styles.backBtn}>
                    <span style={styles.backText}>← Retour</span>
                </button>
                <div style={styles.headerTitle}>Consultation</div>
            </div>

            <div style={styles.scroll}>
                {erreur && (
                    <div style={{ padding: 12, color: COLORS.danger, textAlign: 'center' }}>
                        {erreur}
                    </div>
                )}

                <Card>
                    <SectionTitle title="Motif de consultation" />
                    <InputField
                        label="Motif principal *"
                        value={consultation.motif}
                        onChangeText={(v) => update('motif', v)}
                        placeholder="Ex : céphalées, fatigue, contrôle tension..."
                    />
                </Card>

                <Card>
                    <SectionTitle title="Constantes vitales" />
                    <div style={styles.taRow}>
                        <div style={styles.taInput}>
                            <InputField
                                label="Tension artérielle (mmHg)"
                                value={consultation.ta}
                                onChangeText={(v) => update('ta', v)}
                                placeholder="Ex : 130/85"
                            />
                        </div>
                        {taStatus() && <div style={{ ...styles.taIndicator, backgroundColor: taStatus() }} />}
                    </div>
                    <InputField
                        label="Fréquence cardiaque (bpm)"
                        value={consultation.fc}
                        onChangeText={(v) => update('fc', v)}
                        placeholder="Ex : 78"
                    />
                    <InputField
                        label="Température (°C)"
                        value={consultation.temperature}
                        onChangeText={(v) => update('temperature', v)}
                        placeholder="Ex : 37.5"
                    />
                    <InputField
                        label="SpO2 (%)"
                        value={consultation.spo2}
                        onChangeText={(v) => update('spo2', v)}
                        placeholder="Ex : 98"
                    />
                </Card>

                <Card>
                    <SectionTitle title="Examen clinique & diagnostic" />
                    <InputField
                        label="Examen clinique"
                        value={consultation.examenClinique}
                        onChangeText={(v) => update('examenClinique', v)}
                        placeholder="Observations à l'examen physique..."
                        multiline
                        numberOfLines={3}
                    />
                    <InputField
                        label="Diagnostic retenu *"
                        value={consultation.diagnostic}
                        onChangeText={(v) => update('diagnostic', v)}
                        placeholder="Ex : HTA mal contrôlée..."
                        multiline
                        numberOfLines={2}
                    />
                </Card>

                <div style={styles.buttonRow}>
                    <PrimaryButton
                        label={loading ? 'Enregistrement...' : 'Enregistrer la consultation'}
                        onClick={enregistrer}
                        variant="primary"
                        style={{ flex: 1, opacity: loading ? 0.6 : 1 }}
                    />
                </div>

                <div style={{ height: 90 }} />
            </div>
        </div>
    )
}

const styles = {
    safe:        { height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: COLORS.primary, overflow: 'hidden' },
    header:      { backgroundColor: COLORS.primary, padding: `${SPACING.md}px ${SPACING.xl}px ${SPACING.lg}px` },
    backBtn:     { marginBottom: SPACING.sm },
    backText:    { color: COLORS.primaryAccent, fontSize: FONTS.base },
    headerTitle: { color: COLORS.white, fontSize: FONTS.xl, fontWeight: 600, marginBottom: SPACING.sm },
    scroll:      { flex: 1, overflowY: 'auto', backgroundColor: COLORS.bgPage, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: `${SPACING.lg}px ${SPACING.lg}px 0` },
    taRow:       { display: 'flex', alignItems: 'center', gap: SPACING.sm },
    taInput:     { flex: 1 },
    taIndicator: { width: 10, height: 10, borderRadius: 5, marginTop: 18, flexShrink: 0 },
    buttonRow:   { display: 'flex', gap: SPACING.sm, marginBottom: SPACING.sm },
}