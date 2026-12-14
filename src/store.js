import { create } from 'zustand';
import {
  fetchAllSosyncData,
  createEmergencyInSupabase,
  updateEmergencyInSupabase,
  createHospitalRequestInSupabase,
  updateHospitalRequestStatusInSupabase,
} from './services/sosyncService';

// Helper to generate unique IDs
const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const EMPTY_DATA_STATE = {
  dataSource: 'none',
  emergencies: [],
  hospitalRequests: [],
  notifications: [],
  hospitals: [],
  ambulances: [],
  policeUnits: [],
  fireStations: [],
  selectedRoute: null,
};

const useStore = create(
  (set, get) => ({
    // ---------- Auth ----------
    user: null,
    isAuthenticated: false,
    setAuthSession: (authUser) => {
      set({ user: authUser, isAuthenticated: Boolean(authUser) });
    },
    clearAuthSession: () => set({ user: null, isAuthenticated: false, ...EMPTY_DATA_STATE }),
    logout: () => set({ user: null, isAuthenticated: false, ...EMPTY_DATA_STATE }),

    // ---------- Data (never preloaded with demo records) ----------
    ...EMPTY_DATA_STATE,
    dataLoading: false,
    dataError: '',
    loadFromSupabase: async () => {
      if (!get().user?.id) {
        set({ ...EMPTY_DATA_STATE, dataLoading: false, dataError: '' });
        return;
      }
      set({ dataLoading: true, dataError: '' });
      try {
        const live = await fetchAllSosyncData();
        if (live) {
          set({
            dataSource: 'supabase',
            hospitals: live.hospitals,
            ambulances: live.ambulances,
            policeUnits: live.policeUnits,
            fireStations: live.fireStations,
            emergencies: live.emergencies,
            notifications: live.notifications,
            hospitalRequests: live.hospitalRequests,
            dataLoading: false,
          });
        } else {
          set({ dataLoading: false });
        }
      } catch (err) {
        set({ dataLoading: false, dataError: err.message || 'Unable to sync data from Supabase.' });
      }
    },

    // ---------- UI ----------
    toast: null,
    showToast: (message, type = 'info') => {
      const id = Date.now();
      set({ toast: { id, message, type } });
      setTimeout(() => set({ toast: null }), 4000);
    },
    removeToast: () => set({ toast: null }),
    triggerSimulatedCall: (targetName, targetDetail = '') => {
      const message = targetDetail ? `Calling ${targetName} — ${targetDetail}` : `Calling ${targetName}`;
      set({ toast: { id: Date.now(), message, type: 'call' } });
      setTimeout(() => set(state => ({ toast: state.toast?.type === 'call' ? null : state.toast })), 2500);
    },

    // ---------- Notifications ----------
    addNotification: (text, type = 'info') => {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const newNotif = { id: `NOTIF-${Date.now()}`, time: timeStr, text, type };
      set(state => ({ notifications: [newNotif, ...state.notifications.slice(0, 15)] }));
    },
    markNotificationAsRead: (id) => {
      set(state => ({ notifications: state.notifications.filter(n => n.id !== id) }));
    },

    // ---------- Emergencies ----------
    addEmergency: async (reportData) => {
      const userId = get().user?.id || null;
      const hospitals = get().hospitals || [];
      try {
        const created = await createEmergencyInSupabase(reportData, userId, hospitals);
        if (created) {
          set(state => ({ emergencies: [created, ...state.emergencies] }));
          get().showToast(`Incident ${created.id} logged to Supabase!`, 'success');
          get().addNotification(`Emergency ${created.id} reported in ${created.sector} (${created.type})`, 'error');
          return created.id;
        }
      } catch (err) {
        get().showToast(err.message || 'Supabase insert failed; saved locally.', 'warning');
      }

      const fallbackId = generateId('EMG');
      const now = new Date();
      const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString()}`;
      const sectorsCoords = {
        "Sector 17": [30.7431, 76.7790],
        "Sector 22": [30.7390, 76.7590],
        "Sector 35": [30.7190, 76.7420],
        "Sector 43": [30.7140, 76.7230],
        "Sector 15": [30.7480, 76.7650],
        "Sector 26": [30.7460, 76.7960]
      };
      const targetCoords = sectorsCoords[reportData.sector] || [30.7333 + (Math.random() - 0.5) * 0.04, 76.7794 + (Math.random() - 0.5) * 0.04];
      const newReport = {
        id: fallbackId,
        reporterName: reportData.fullName || 'Anonymous Citizen',
        reporterPhone: reportData.phone || '+91 99000 00000',
        type: reportData.emergencyType || 'General Emergency',
        sector: reportData.sector || 'Sector 22',
        coords: targetCoords,
        priority: reportData.priority || 'High',
        description: reportData.description || 'Emergency alert logged via mobile portal.',
        reportedTime: formattedDate,
        assignedAmbulance: 'Amb A-102',
        assignedPolice: 'POL-17',
        nearestHospital: 'PGIMER Chandigarh',
        status: 'Open',
        responseTime: 'Pending',
        requesterId: userId,
        ...reportData.extra
      };
      set(state => ({ emergencies: [newReport, ...state.emergencies] }));
      get().showToast(`Incident ${newReport.id} logged!`, 'success');
      get().addNotification(`Emergency ${newReport.id} reported in ${newReport.sector} (${newReport.type})`, 'error');
      return newReport.id;
    },
    updateEmergency: async (id, updates) => {
      const target = get().emergencies.find(e => e.id === id || e.emergencyUuid === id);
      if (target?.emergencyUuid) {
        try {
          const updated = await updateEmergencyInSupabase(target.emergencyUuid, updates, get().user?.id || null);
          if (updated) {
            set(state => ({ emergencies: state.emergencies.map(e => (e.id === target.id ? updated : e)) }));
            get().showToast(`Incident ${target.id} updated`, 'success');
            return;
          }
        } catch (err) {
          get().showToast(err.message || 'Failed to update incident in Supabase.', 'error');
          return;
        }
      }
      set(state => ({ emergencies: state.emergencies.map(e => (e.id !== id ? e : { ...e, ...updates })) }));
      get().showToast(`Incident ${id} updated`, 'success');
    },

    // ---------- Hospital Requests ----------
    addHospitalRequest: async ({ incidentId = null, hospitalId, details = {} }) => {
      const requesterId = get().user?.id || null;
      if (!requesterId) {
        get().showToast('Please sign in to submit a hospital assistance request.', 'error');
        return null;
      }
      try {
        const created = await createHospitalRequestInSupabase({
          incidentId,
          hospitalId,
          notes: details.notes || '',
          userId: requesterId,
          hospitals: get().hospitals,
          emergencies: get().emergencies,
        });
        if (created) {
          set(state => ({ hospitalRequests: [created, ...state.hospitalRequests] }));
          get().showToast(`Hospital assistance request ${created.id} submitted`, 'info');
          return created.id;
        }
      } catch (err) {
        get().showToast(err.message || 'Unable to submit hospital request.', 'error');
        return null;
      }
      const id = generateId('REQ');
      const request = { id, incidentId, hospitalId, requesterId, status: 'Pending', ...details, createdAt: new Date().toISOString() };
      set(state => ({ hospitalRequests: [request, ...state.hospitalRequests] }));
      get().showToast(`Hospital assistance request ${id} created`, 'info');
      return id;
    },
    updateHospitalRequestStatus: async (id, status) => {
      const target = get().hospitalRequests.find(r => r.id === id || r.requestUuid === id);
      if (target?.requestUuid) {
        try {
          const updated = await updateHospitalRequestStatusInSupabase(target.requestUuid, status, get().user?.id || null);
          if (updated) {
            set(state => ({ hospitalRequests: state.hospitalRequests.map(r => (r.requestUuid === target.requestUuid ? updated : r)) }));
            get().showToast(`Request ${target.id} status changed to ${status}`, 'info');
            return;
          }
        } catch (err) {
          get().showToast(err.message || 'Failed to update hospital request.', 'error');
          return;
        }
      }
      set(state => ({ hospitalRequests: state.hospitalRequests.map(r => (r.id !== id ? r : { ...r, status })) }));
      get().showToast(`Request ${id} status changed to ${status}`, 'info');
    },

    // ---------- Map & Route ----------
    selectedRoute: null,
    drawRoute: (originCoords, destinationCoords, responderName) => {
      set({ selectedRoute: { origin: originCoords, destination: destinationCoords, responder: responderName } });
      get().showToast(`🗺️ Telemetry polyline generated for ${responderName}`, 'info');
    },
    clearRoute: () => set({ selectedRoute: null }),

    // ---------- Initialization ----------
    initializeData: () => {
      if (get().user?.id) {
        get().loadFromSupabase();
      }
    },

    // ---------- Simulation Loop ----------
    _initSimulation: () => {
      return () => {};
    }
  })
);

export default useStore;
