import { getToken } from '../utils/authStorage'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

// Fonction de base
export const fetchFromBackend = async(url) => {
    const token = getToken()
    // console.log("TOKEN ENVOYE API :", token)

    const headers = {
        "Content-Type": "application/json"
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${BASE_URL}${url}`, {
        headers
    })

    if (!response.ok) {
        const error = await response.text()
        console.error("ERREUR API :", error)
        throw new Error(`Erreur ${response.status}`)
    }

    return await response.json()
}

// Patients
export const fetchPatientsFromBackend = async () => {
    const data = await fetchFromBackend('/api/patients/')
    return data.patients
}

// Médecins
export const fetchDoctorsFromBackend = async () => {
    const data = await fetchFromBackend('/api/medecins/')
    return data.medecins
}

// Créer un médecin
export const createMedecinInBackend = async (medecinData) => {
    const response = await fetch(`${BASE_URL}/api/medecins/inscription/`, {
        method: 'POST',
        headers: {
            'Content-Type':  'application/json',
            'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({
            username:   `${medecinData.nom.toUpperCase()}.${medecinData.prenom.toLowerCase()}`,
            email:      medecinData.email,
            password:   medecinData.password,
            password2:  medecinData.password,
            specialite: medecinData.specialite,
            telephone:  medecinData.telephone,
        })
    })
    if (!response.ok) {
        const err = await response.json()
        throw new Error(JSON.stringify(err))
    }
    return await response.json()
}

// Rendez-vous
export const fetchAppointmentsFromBackend = async() => {
    const data = await fetchFromBackend("/api/rendezvous/")
    console.log("RDV API :", data)
    return (data.rendezvous || data.results || data)
}

// Rendez-vous par médecin
export const fetchAppointmentsByMedecin = async (medecin_id) => {
    const data = await fetchFromBackend(`/api/rendezvous/medecin/${medecin_id}/`)
    return data.rendezvous
}

// Rendez-vous par patient
export const fetchAppointmentsByPatient = async (patient_id) => {
    const data = await fetchFromBackend(`/api/rendezvous/patient/${patient_id}/`)
    return data.rendezvous
}

// Consultations
export const fetchConsultationsFromBackend = async () => {
    const data = await fetchFromBackend('/api/consultations/')
    return data.consultations
}

// Ajouter un RDV
export const createAppointmentInBackend = async (rdvData) => {
    console.log("DONNEES ENVOYEES AU BACKEND :", rdvData)

    const response = await fetch(`${BASE_URL}/api/rendezvous/creer/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({
            patientId: Number(rdvData.patientId),
            medecinId: Number(rdvData.medecinId),
            dateHeure: rdvData.dateHeure,
            motif: rdvData.motif,
            lieu: rdvData.lieu || "",
            duree: Number(rdvData.duree) || 30,
            notes: rdvData.notes || ""
        })
    })

    const data = await response.json()

    if (!response.ok) {
        console.error("ERREUR BACKEND RDV :", data)
        throw new Error("Erreur création RDV")
    }

    return data
}

// Modifier statut RDV
// export const updateAppointmentStatus = async (rdv_id, statut) => {
//     const response = await fetch(`${BASE_URL}/api/rendezvous/${rdv_id}/statut/`, {
//         method: 'PUT',
//         headers: {
//             'Content-Type':  'application/json',
//             'Authorization': `Bearer ${getToken()}`
//         },
//         body: JSON.stringify({ statut })
//     })
//     if (!response.ok) throw new Error('Erreur modification statut')
//     return await response.json()
// }

// Notifications
export const fetchNotificationsFromBackend = async () => {
    const data = await fetchFromBackend('/api/notifications/')
    return data.notifications
}

export const markNotificationAsRead = async (notification_id) => {
    
    const response = await fetch(`${BASE_URL}/api/notifications/${notification_id}/lu/`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${getToken()}` }
    })
    if (!response.ok) throw new Error('Erreur notification')
    return await response.json()
}

export const deleteAppointmentFromBackend = async (rdvId) => {
    console.log("🗑️ SUPPRESSION RDV ID :", rdvId)

    try {
        const response = await fetch(`${BASE_URL}/api/rendezvous/${rdvId}/`, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${getToken()}`
            }
        })

        console.log("📡 RÉPONSE DELETE STATUS:", response.status)

        if (!response.ok) {
            const error = await response.text()
            console.error("❌ ERREUR SUPPRESSION RDV :", error)
            throw new Error(`Erreur suppression RDV : ${response.status}`)
        }

        console.log("✅ RDV SUPPRIMÉ DU BACKEND")

        // Le backend peut retourner 204 No Content
        if (response.status === 204) {
            return true
        }

        // Si le backend retourne du JSON
        try {
            return await response.json()
        } catch {
            return true
        }

    } catch (error) {
        console.error("❌ ERREUR LORS DE LA SUPPRESSION:", error)
        throw error
    }
}

// ================================
// METTRE À JOUR RDV (POUR APPELER, CHANGER PRIORITÉ, ETC.)
// ================================
export const updateAppointmentInBackend = async (rdvId, updateData) => {
    console.log("🔄 MISE À JOUR RDV ID :", rdvId)
    console.log("📦 DONNÉES DE MISE À JOUR :", updateData)

    const response = await fetch(`${BASE_URL}/api/rendezvous/${rdvId}/`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${getToken()}`
        },
        body: JSON.stringify(updateData)
    })

    if (!response.ok) {
        const error = await response.text()
        console.error("❌ ERREUR MISE À JOUR RDV :", error)
        throw new Error(`Erreur mise à jour RDV : ${response.status}`)
    }

    const data = await response.json()
    console.log("✅ RDV MIS À JOUR :", data)
    return data
}