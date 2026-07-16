import { useState, useEffect } from 'react'

import './App.css'
import './styles/css/responsable.css'
import './styles/css/gestion-dossier.css'
import './styles/css/gestion-rdv.css'
import './styles/css/suivi-flux.css'
import GestionDossier from './screens/GestionDossier'
import GestionRdv from './screens/GestionRdv'
import SuiviFlux from './screens/SuiviFlux'
import GestionMedecins from './screens/GestionMedecins'
import { StatistiqueGeneral } from './screens/Statistique'
import { DashboardLayout } from './components/DashboardLayout'
import {
  initialDossiers,
  initialFileAttente,
  initialNotifications
} from './data/mockData'
import {
  syncStoredPatientsFromDossiers,
  getStoredConsultations,
  saveStoredConsultations,
  createSharedConsultation,
  getStoredAppointments,
  saveStoredAppointments,
  createSharedAppointment
} from './utils/authStorage'
import {
  fetchAppointmentsFromBackend,
  fetchDoctorsFromBackend,
  fetchPatientsFromBackend,
  fetchNotificationsFromBackend,
  createAppointmentInBackend,
  deleteAppointmentFromBackend
} from './services/backendAdapter'

function Dashboard() {
  const [activeSection, setActiveSection] = useState('stats')
  const [searchQuery, setSearchQuery] = useState('')

  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('notifications') || 'null')
      return Array.isArray(stored) ? stored : initialNotifications
    } catch {
      return initialNotifications
    }
  })

  const [medecins, setMedecins] = useState([])
  const [dossiers, setDossiers] = useState(initialDossiers)
  const [rendezVous, setRendezVous] = useState(() => getStoredAppointments())
  const [consultations, setConsultations] = useState(() => getStoredConsultations())
  const [toasts, setToasts] = useState([])
  const [pendingRequests, setPendingRequests] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('rdvRequests') || '[]')
      return Array.isArray(stored) ? stored : []
    } catch {
      return []
    }
  })
  const [fileAttente, setFileAttente] = useState(initialFileAttente)

  const reloadMedecins = async () => {
    try {
      const doctorsData = await fetchDoctorsFromBackend()
      if (doctorsData?.length) {
        setMedecins(doctorsData.map(m => ({
          id: m.id,
          username: m.username,
          nom: m.nom || m.username || '',
          prenom: m.prenom || '',
          specialite: m.specialite || '',
          email: m.email || '',
          telephone: m.telephone || '',
          disponibilite: true
        })))
      }
    } catch {
      console.warn('Erreur rechargement médecins')
    }
  }

  useEffect(() => {
    localStorage.setItem('rdvRequests', JSON.stringify(pendingRequests))
  }, [pendingRequests])

  useEffect(() => {
    try {
      localStorage.setItem('notifications', JSON.stringify(notifications))
    } catch (e) {
      console.warn('Could not persist notifications', e)
    }
  }, [notifications])

  useEffect(() => {
    syncStoredPatientsFromDossiers(dossiers)
  }, [dossiers])

  useEffect(() => {
    saveStoredConsultations(consultations)
  }, [consultations])

  useEffect(() => {
    saveStoredAppointments(rendezVous)
  }, [rendezVous])

  // Construction automatique de la file d'attente à partir des rendez-vous du jour
  useEffect(() => {
    const maintenant = new Date()
    const dateAujourdhui = maintenant.toLocaleDateString('en-CA')

    const rdvDuJour = rendezVous
      .filter(rdv => {
        const dateRdv = new Date(rdv.dateHeure || rdv.date_heure)
        const dateRdvFormatee = dateRdv.toLocaleDateString('en-CA')

        return (
          dateRdvFormatee === dateAujourdhui &&
          rdv.statut !== 'annulé' &&
          rdv.statut !== 'terminé'
        )
      })
      .map(rdv => {
        const heureArrivee = new Date(rdv.dateHeure || rdv.date_heure)
        const tempsAttente = Math.max(
          0,
          Math.floor((maintenant - heureArrivee) / 60000)
        )

        return {
          id: rdv.id,
          patientId: rdv.patientId || rdv.patient_id,
          nomPatient: rdv.nomPatient || rdv.patient_nom || rdv.patientName || 'Patient',
          statut: rdv.statutFlux || rdv.statut_flux || 'en_attente',
          priorite: rdv.priorite || 'normale',
          heureArrivee,
          tempsAttente
        }
      })

    setFileAttente(rdvDuJour)
  }, [rendezVous])

  useEffect(() => {
    const loadBackendData = async () => {
      try {
        const [
          patientsData,
          doctorsData,
          appointmentsData,
          notificationsData
        ] = await Promise.all([
          fetchPatientsFromBackend(),
          fetchDoctorsFromBackend(),
          fetchAppointmentsFromBackend(),
          fetchNotificationsFromBackend()
        ])

        if (Array.isArray(patientsData) && patientsData.length) {
          setDossiers(patientsData.map(p => ({
            ...p,
            patientId: p.patientId || p.patient_id || p.id,
            nomPatient: p.nomPatient || p.username || p.nom || p.email || 'Patient'
          })))
        }

        if (Array.isArray(doctorsData) && doctorsData.length) {
          setMedecins(doctorsData.map(m => ({
            id: m.id,
            username: m.username,
            nom: m.nom || m.username || '',
            prenom: m.prenom || '',
            specialite: m.specialite || '',
            email: m.email || '',
            telephone: m.telephone || '',
            disponibilite: true
          })))
        }

        if (Array.isArray(appointmentsData) && appointmentsData.length) {
          setRendezVous(appointmentsData)
          saveStoredAppointments(appointmentsData)
        }

        if (Array.isArray(notificationsData) && notificationsData.length) {
          setNotifications(notificationsData)
        }
      } catch (err) {
        console.warn('Backend non disponible, données mock utilisées', err)
      }
    }

    loadBackendData()
  }, [])

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }

  const pushConfirmToast = ({ message, onConfirm, timeout = 30000 }) => {
    const id = `t${Date.now()}`
    const t = {
      id,
      type: 'confirm',
      message,
      actions: [
        {
          label: 'Confirmer',
          onClick: () => {
            try {
              onConfirm()
            } finally {
              removeToast(id)
            }
          }
        },
        { label: 'Annuler', onClick: () => removeToast(id) }
      ]
    }

    setToasts(prev => [t, ...prev])

    if (timeout > 0) {
      setTimeout(() => removeToast(id), timeout)
    }

    return id
  }

  const handleAjouterDossier = (newDossier) => {
    const normalized = {
      ...newDossier,
      patientId: newDossier.patientId || newDossier.patient_id || newDossier.id,
      nomPatient: newDossier.nomPatient || newDossier.username || 'Patient'
    }

    const nextDossiers = [...dossiers, normalized]
    setDossiers(nextDossiers)
    syncStoredPatientsFromDossiers(nextDossiers)
  }

  const handleModifierDossier = (updatedDossier) => {
    const nextDossiers = dossiers.map(dossier =>
      dossier.id === updatedDossier.id ? updatedDossier : dossier
    )

    setDossiers(nextDossiers)
    syncStoredPatientsFromDossiers(nextDossiers)
  }

  const handleAnnulerRdv = (rdvId) => {
    pushConfirmToast({
      message: `Confirmer l'annulation du rendez-vous ${rdvId} ?`,
      onConfirm: async () => {
        try {
          await updateAppointmentStatus(rdvId, 'annule')
        } catch {
          console.warn('Statut non mis à jour en backend')
        }

        setRendezVous(prev => prev.map(rdv =>
          rdv.id === rdvId
            ? { ...rdv, statut: 'annulé', dateModification: new Date().toISOString() }
            : rdv
        ))
      }
    })
  }

  const handleAjouterRendezVous = async (nouveauRdv) => {
    const normalizedRdv = {
      ...nouveauRdv,
      id: nouveauRdv.id || `rdv_${Date.now()}`,
      statut: nouveauRdv.statut || 'planifié'
    }

    try {
      const result = await createAppointmentInBackend(normalizedRdv)
      setRendezVous(prev => [...prev, result?.rendezvous || normalizedRdv])
    } catch {
      setRendezVous(prev => [...prev, normalizedRdv])
    }
  }

  const handleReporterRdv = (rdvId, nouvelleDateHeure) => {
    pushConfirmToast({
      message: `Confirmer le report du rendez-vous ${rdvId} au ${new Date(nouvelleDateHeure).toLocaleString()} ?`,
      onConfirm: () => {
        setRendezVous(prev => prev.map(rdv =>
          rdv.id === rdvId
            ? {
                ...rdv,
                dateHeure: nouvelleDateHeure,
                statut: 'reporté',
                dateModification: new Date().toISOString()
              }
            : rdv
        ))

        setNotifications(prev => [
          {
            id: `n${Date.now()}`,
            contenus: `Rendez-vous ${rdvId} reporté au ${new Date(nouvelleDateHeure).toLocaleString()}.`,
            date: new Date().toISOString(),
            statut: 'non_lu',
            id_envoyeur: 'system',
            nom_envoyeur: 'Système'
          },
          ...prev
        ])
      }
    })
  }

  const handleModifierRdv = (updatedRdv) => {
    pushConfirmToast({
      message: `Confirmer la modification du rendez-vous ${updatedRdv.id} ?`,
      onConfirm: () => {
        setRendezVous(prev => prev.map(rdv =>
          rdv.id === updatedRdv.id
            ? {
                ...rdv,
                ...updatedRdv,
                statut: updatedRdv.statut || 'confirmé',
                dateModification: new Date().toISOString()
              }
            : rdv
        ))

        setNotifications(prev => [
          {
            id: `n${Date.now()}`,
            contenus: `Rendez-vous ${updatedRdv.id} modifié.`,
            date: new Date().toISOString(),
            statut: 'non_lu',
            id_envoyeur: 'system',
            nom_envoyeur: 'Système'
          },
          ...prev
        ])
      }
    })
  }

  const handleAppelerPatient = (patientId) => {
    setFileAttente(prev => prev.map(patient =>
      patient.id === patientId
        ? { ...patient, statut: 'appele' }
        : patient
    ))

    setRendezVous(prev => prev.map(rdv =>
      rdv.id === patientId
        ? { ...rdv, statutFlux: 'appele' }
        : rdv
    ))
  }

  const handleChangerPriorite = (patientId, priorite) => {
    setFileAttente(prev => prev.map(patient =>
      patient.id === patientId
        ? { ...patient, priorite }
        : patient
    ))

    setRendezVous(prev => prev.map(rdv =>
      rdv.id === patientId
        ? { ...rdv, priorite }
        : rdv
    ))
  }

  const handleConfirmerConsultation = (patientId) => {
    const patient = dossiers.find(item =>
      item.id === patientId || item.patientId === patientId
    )

    setFileAttente(prev => prev.map(patientItem =>
      patientItem.id === patientId
        ? { ...patientItem, statut: 'en_cours' }
        : patientItem
    ))

    setRendezVous(prev => prev.map(rdv =>
      rdv.id === patientId
        ? { ...rdv, statutFlux: 'en_cours' }
        : rdv
    ))

    setConsultations(prev => {
      const matchingPatientId = patient?.patientId || patient?.id || patientId
      const existing = prev.find(item => item.patientId === matchingPatientId)

      const nextConsultations = existing
        ? prev.map(item =>
            item.patientId === matchingPatientId
              ? {
                  ...item,
                  statut: 'En cours',
                  etape: 'consultation',
                  note: `Consultation confirmée pour ${patient?.nomPatient || 'le patient'}.`,
                  date: new Date().toISOString(),
                  medecin: patient?.medecin?.prenom
                    ? `${patient.medecin.prenom} ${patient.medecin.nom}`
                    : item.medecin || 'Médecin'
                }
              : item
          )
        : [
            ...prev,
            createSharedConsultation({
              patientId: matchingPatientId,
              patientName: patient?.nomPatient || 'Patient',
              medecin: patient?.medecin?.prenom
                ? `${patient.medecin.prenom} ${patient.medecin.nom}`
                : 'Médecin',
              motif: 'Consultation médicale',
              date: new Date().toISOString(),
              statut: 'En cours',
              etape: 'consultation',
              note: `Consultation confirmée pour ${patient?.nomPatient || 'le patient'}.`,
              bilans: [
                { libelle: 'Température', resultat: 'À renseigner' },
                { libelle: 'Observation', resultat: 'À compléter' }
              ],
              prescriptions: [
                {
                  medicament: 'Paracétamol',
                  dosage: '500 mg',
                  frequence: '3 fois par jour',
                  duree: '3 jours'
                }
              ]
            })
          ]

      saveStoredConsultations(nextConsultations)
      return nextConsultations
    })
  }

  const handleTerminerPatient = async (patientId) => {
    try {
      await deleteAppointmentFromBackend(patientId)
    } catch (error) {
      console.warn('Suppression backend impossible, suppression locale conservée', error)
    }

    setRendezVous(prev => prev.filter(rdv => rdv.id !== patientId))

    setFileAttente(prev => prev.map(patientItem =>
      patientItem.id === patientId
        ? { ...patientItem, statut: 'termine' }
        : patientItem
    ))

    setConsultations(prev => {
      const matchingPatientId =
        dossiers.find(item => item.id === patientId || item.patientId === patientId)?.patientId
        || patientId

      const nextConsultations = prev.map(item =>
        item.patientId === matchingPatientId
          ? {
              ...item,
              statut: 'Terminée',
              etape: 'suivi',
              note: 'Consultation terminée et transmise au patient.'
            }
          : item
      )

      saveStoredConsultations(nextConsultations)
      return nextConsultations
    })
  }

  const handleValiderDemande = (requestId, propositionData) => {
    setPendingRequests(prev => {
      const request = prev.find(r => r.id === requestId)

      const updates = prev.map(requestItem => {
        if (requestItem.id !== requestId) return requestItem

        return {
          ...requestItem,
          statut: 'confirmé',
          proposition: {
            ...propositionData,
            notifiedDoctor: true,
            dateReservee: new Date().toISOString()
          }
        }
      })

      if (request) {
        setRendezVous(current => [
          ...current,
          createSharedAppointment({
            id: `r${Date.now()}`,
            patientId: request.patientId,
            dossierId: request.dossierId || request.patientDossierId || '',
            patientName: request.patientName || request.nomPatient || '',
            medecinId: propositionData.medecinId || null,
            dateHeure: propositionData.dateHeure,
            duree: propositionData.duree || 30,
            statut: 'confirmé',
            motif: request.motif,
            lieu: propositionData.lieu,
            notes: `RDV confirmé et médecin notifié${propositionData.note ? ` : ${propositionData.note}` : ''}`
          })
        ])
      }

      return updates
    })
  }

  const handleAjouterMedecin = async () => {
    await reloadMedecins()
  }

  const availableMedecins = medecins.filter(m => m.disponibilite !== false)

  const renderSectionComponent = () => {
    switch (activeSection) {
      case 'stats':
        return (
          <StatistiqueGeneral
            medecins={medecins}
            dossiers={dossiers}
            rendezVous={rendezVous}
          />
        )

      case 'dossier':
        return (
          <GestionDossier
            dossiers={dossiers}
            rendezVous={rendezVous}
            medecins={medecins}
            onAjouterDossier={handleAjouterDossier}
            onModifierDossier={handleModifierDossier}
            searchQuery={searchQuery}
          />
        )

      case 'rdv':
        return (
          <GestionRdv
            rendezVous={rendezVous}
            pendingRequests={pendingRequests}
            medecins={medecins}
            dossiers={dossiers}
            fileAttente={fileAttente}
            onAnnulerRdv={handleAnnulerRdv}
            onAjouterRendezVous={handleAjouterRendezVous}
            onValiderDemande={handleValiderDemande}
            onReporterRdv={handleReporterRdv}
            onModifierRdv={handleModifierRdv}
          />
        )

      case 'suivi':
        return (
          <SuiviFlux
            fileAttente={fileAttente}
            onAppelerPatient={handleAppelerPatient}
            onChangerPriorite={handleChangerPriorite}
            onConfirmerConsultation={handleConfirmerConsultation}
            onTerminerPatient={handleTerminerPatient}
          />
        )

      case 'medecins':
        return (
          <GestionMedecins
            medecins={medecins}
            onAjouterMedecin={handleAjouterMedecin}
          />
        )

      default:
        return null
    }
  }

  return (
    <DashboardLayout
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onSignOut={() => {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={notifications}
      toasts={toasts}
    >
      {renderSectionComponent()}
    </DashboardLayout>
  )
}

export default Dashboard
