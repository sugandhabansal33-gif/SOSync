import React, { createContext, useContext, useMemo, useEffect } from 'react';
import useStore from '../store';
import { subscribeToSosyncRealtime } from '../services/sosyncService';

const EmergencyContext = createContext();

export function EmergencyProvider({ children }) {
  const {
    user,
    dataSource,
    dataLoading,
    dataError,
    emergencies,
    hospitals,
    ambulances,
    policeUnits,
    fireStations,
    notifications,
    selectedRoute,
    toast,
    hospitalRequests,
    loadFromSupabase,
    addEmergency,
    updateEmergency,
    addHospitalRequest,
    updateHospitalRequestStatus,
    addNotification,
    showToast,
    triggerSimulatedCall,
    drawRoute,
    clearRoute,
  } = useStore();

  useEffect(() => {
    if (!user?.id) return undefined;
    loadFromSupabase();
    const unsubscribe = subscribeToSosyncRealtime(() => {
      loadFromSupabase();
    });
    return unsubscribe;
  }, [loadFromSupabase, user?.id]);

  const stats = useMemo(() => {
    const total = emergencies.length;
    const active = emergencies.filter(e => e.status !== 'Resolved').length;
    const resolved = emergencies.filter(e => e.status === 'Resolved').length;
    const critical = emergencies.filter(e => e.priority === 'Critical').length;
    const activeAmbulances = ambulances.filter(a => a.status === 'Available').length;
    const availableBeds = hospitals.reduce((acc, h) => acc + (h.bedsAvailable || 0), 0);
    return {
      total,
      active,
      resolved,
      critical,
      activeAmbulances,
      availableBeds,
      totalHospitals: hospitals.length,
      totalPolice: policeUnits.length,
      totalFire: fireStations.length,
    };
  }, [emergencies, ambulances, hospitals, policeUnits, fireStations]);

  const value = {
    dataSource,
    dataLoading,
    dataError,
    emergencies,
    hospitals,
    ambulances,
    policeUnits,
    fireStations,
    notifications,
    selectedRoute,
    toast,
    stats,
    showToast,
    triggerSimulatedCall,
    reloadSosyncData: loadFromSupabase,
    addEmergencyReport: addEmergency,
    drawRoute,
    clearRoute,
    updateEmergency,
    addHospitalRequest,
    updateHospitalRequestStatus,
    addNotification,
    hospitalRequests,
  };

  return (
    <EmergencyContext.Provider value={value}>
      {children}
    </EmergencyContext.Provider>
  );
}

export function useEmergency() {
  const context = useContext(EmergencyContext);
  if (!context) throw new Error('useEmergency must be used within EmergencyProvider');
  return context;
}
