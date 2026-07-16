import '../styles/css/responsable.css'
import { useState, useEffect } from 'react'

export default function NavBarResponsable({ 
    searchValue, 
    onSearchChange 
}) {
    const [userName, setUserName] = useState('Responsable')

    useEffect(() => {
        try {
            const userSession = localStorage.getItem('user')
            if (userSession) {
                const userObj = JSON.parse(userSession)
                const nameToDisplay = 
                    userObj.name || 
                    userObj.username || 
                    userObj.email?.split('@')[0] || 
                    'Responsable'
                setUserName(nameToDisplay)
            }
        } catch (error) {
            console.error("Erreur lors de la récupération du nom utilisateur :", error)
        }
    }, [])

    const capitalize = (str) => {
        if (!str) return ''
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
    }

    return (
        <nav className="navbar-responsable bg-base-100">
            
            {/* BARRE DE RECHERCHE */}
            <div className="navbar-search-section">
                <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    width="20" 
                    height="20" 
                    viewBox="0 0 24 24"
                    className="search-icon"
                >
                    <circle cx="11" cy="11" r="8" fill="none" stroke="currentColor" strokeWidth="2"/>
                    <path d="m21 21-4.35-4.35" stroke="currentColor" strokeWidth="2" fill="none"/>
                </svg>
                <input 
                    type="text" 
                    placeholder="Rechercher..." 
                    className="input navbar-responsable-input"
                    aria-label="Barre de recherche"
                    value={searchValue ?? ''}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                />
            </div>

            {/* PROFIL */}
            <div className="navbar-profile-section">
                <span className="profile-name">{capitalize(userName)}</span>
                <img 
                    src="https://th.bing.com/th/id/OIP.U0lavRZhl9Y5-e_-UiptAwHaHa?w=172&h=180&c=7&r=0&o=7&pid=1.7&rm=3" 
                    alt="Photo de profil" 
                    className="profile-image" 
                />
            </div>

        </nav>
    )
}