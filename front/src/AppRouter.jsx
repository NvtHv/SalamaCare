import { Navigate, Routes, Route } from 'react-router-dom'
import Login from './screens/login'
import Dashboard from './Dashboard'
import PatientDashboard from './screens/PatientDashboard'
import PrivateRoute from './screens/PrivateRoute'
import DashboardScreen from './screens/DashboardScreen'
import ConsultationScreen from './screens/ConsultationScreen'
import BilanScreen from './screens/BilanScreen'
import PrescriptionScreen from './screens/PrescriptionScreen'
import OrientationScreen from './screens/OrientationScreen'
import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import AppNavigator from './navigation/AppNavigator';
import DossierScreen from './screens/DossierScreen'

export default function AppRouter() {
  return (
    <Routes>
      {/* Route publique - Authentification unique */}
      <Route path="/login" element={<Login />} />
      
      {/* Responsable — 2 routes possibles */}
      <Route
        path="/dashboard"
        element={
          <PrivateRoute requiredType="responsable">
            <Dashboard />
          </PrivateRoute>
        }
      />
      {/* Routes protégées - Patient */}
      <Route 
        path="/dashboard/patient" 
        element={
          <PrivateRoute requiredType="patient">
            <PatientDashboard/>
          </PrivateRoute>
        } 
      />

      {/* Routes protégées - Médecin */}
      <Route 
        path="/dashboard/medecin" 
        element={
          <PrivateRoute requiredType="medecin">
            <DashboardScreen/>
          </PrivateRoute>
        } 
      />
      <Route 
        path="/dossier/:rdv_id" 
        element={
          <PrivateRoute requiredType="medecin">
            <DossierScreen/>
          </PrivateRoute>
        } 
      />
      
      <Route 
        path="/consultations/:rdv_id" 
        element={
          <PrivateRoute requiredType="medecin">
            <ConsultationScreen/>
          </PrivateRoute>
        } 
      />
      <Route 
        path="/bilan/:rdv_id" 
        element={
          <PrivateRoute requiredType="medecin">
            <BilanScreen/>
          </PrivateRoute>
        } 
      />
      <Route 
        path="/prescription/:rdv_id" 
        element={
          <PrivateRoute requiredType="medecin">
            <PrescriptionScreen/>
          </PrivateRoute>
        } 
      />

      <Route 
        path="/orientation/:rdv_id" 
        element={
          <PrivateRoute requiredType="medecin">
            <OrientationScreen/>
          </PrivateRoute>
        } 
      />
      
      
      {/* Défaut */}
      <Route path="/"  element={<Navigate to="/login" replace />} />
      {/* <Route path="*"  element={<Navigate to="/login" replace />} /> */}
    </Routes>
  )
}

