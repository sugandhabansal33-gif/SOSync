import { sosyncSupabase, isSosyncSupabaseConfigured } from '../config/sosyncSupabaseClient';
import { recommendHospitals } from '../utils/hospitalRecommender';

const SECTOR_COORDS = {
  'Sector 17': [30.7431, 76.7790],
  'Sector 22': [30.7390, 76.7590],
  'Sector 35': [30.7190, 76.7420],
  'Sector 43': [30.7140, 76.7230],
  'Sector 15': [30.7480, 76.7650],
  'Sector 26': [30.7460, 76.7960],
  'Sector 12': [30.7624, 76.7723],
  'Sector 32': [30.7065, 76.7725],
};

function mapHospitalRow(row) {
  const availList = Array.isArray(row.hospital_availability) ? row.hospital_availability : [];
  const latestAvail = [...availList].sort(
    (a, b) => new Date(b.last_updated).getTime() - new Date(a.last_updated).getTime()
  )[0] || {};

  return {
    id: row.code,
    hospitalUuid: row.hospital_id,
    name: row.name,
    type: row.type,
    address: row.address,
    sector: row.sector,
    coords: [Number(row.latitude), Number(row.longitude)],
    bedsAvailable: latestAvail.bed_count ?? 0,
    totalBeds: latestAvail.total_beds ?? 0,
    icuBeds: latestAvail.icu_beds ?? 0,
    doctors: latestAvail.doctors_on_duty ?? 0,
    occupancy: `${latestAvail.occupancy_pct ?? 0}%`,
    equipment: latestAvail.equipment || [],
    status: row.availability || 'Available',
    phone: row.phone || '',
    distance: row.distance_label || '',
    rating: Number(row.rating || 4.5),
    specialties: row.specialties || [],
    image: row.image_url || '',
    imageUrl: row.image_url || '',
    imageCaption: row.image_caption || 'AI-generated illustrative hospital visual (not an actual photograph)',
  };
}

function mapAmbulanceRow(row) {
  return {
    id: row.code,
    ambulanceUuid: row.ambulance_id,
    vehicleNumber: row.vehicle_number,
    driver: row.driver_name || 'Duty Paramedic',
    phone: row.driver_phone || '',
    coords: [Number(row.latitude || 30.7333), Number(row.longitude || 76.7794)],
    sector: row.sector || 'Sector 22',
    destination: row.destination || 'Standby Hub',
    status: row.status || 'Available',
    eta: row.eta || '--',
    assignedEmergencyId: row.assigned_emergency_id || null,
    type: row.type || 'Basic',
  };
}

function mapEmergencyRow(row) {
  return {
    id: row.code,
    emergencyUuid: row.emergency_id,
    requesterId: row.user_id || null,
    reporterName: row.reporter_name,
    reporterPhone: row.reporter_phone,
    type: row.type,
    sector: row.sector,
    address: row.address || '',
    coords: [Number(row.latitude), Number(row.longitude)],
    priority: row.priority,
    description: row.description,
    reportedTime: row.reported_at,
    assignedAmbulance: row.assigned_ambulance_code || null,
    assignedPolice: row.assigned_police_code || null,
    nearestHospital: row.nearest_hospital_name || '',
    requiredHospitalId: row.required_hospital_id || null,
    status: row.status,
    responseTime: row.response_time || 'Pending',
  };
}

function mapHospitalRequestRow(row) {
  return {
    id: row.code || row.request_id,
    requestUuid: row.request_id,
    incidentId: row.emergencies?.code || row.emergency_id || null,
    emergencyUuid: row.emergency_id || null,
    hospitalId: row.medical_facilities?.code || row.hospital_id,
    hospitalUuid: row.hospital_id,
    hospitalName: row.medical_facilities?.name || '',
    requesterId: row.requester_id,
    status: row.status,
    notes: row.notes || '',
    createdAt: row.created_at,
  };
}

export async function fetchAllSosyncData() {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase) {
    return null;
  }

  const [hospRes, ambRes, agyRes, emgRes, notifRes, reqRes] = await Promise.all([
    sosyncSupabase
      .from('medical_facilities')
      .select('*, hospital_availability(*)')
      .order('code', { ascending: true }),
    sosyncSupabase.from('ambulances').select('*').order('code', { ascending: true }),
    sosyncSupabase.from('agencies').select('*').order('code', { ascending: true }),
    sosyncSupabase.from('emergencies').select('*').order('reported_at', { ascending: false }),
    sosyncSupabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(20),
    sosyncSupabase
      .from('hospital_requests')
      .select('*, medical_facilities(code, name), emergencies(code)')
      .order('created_at', { ascending: false }),
  ]);

  if (hospRes.error) throw hospRes.error;
  if (ambRes.error) throw ambRes.error;
  if (agyRes.error) throw agyRes.error;
  if (emgRes.error) throw emgRes.error;

  const hospitals = (hospRes.data || []).map(mapHospitalRow);
  const ambulances = (ambRes.data || []).map(mapAmbulanceRow);
  const agencies = agyRes.data || [];
  const emergencies = (emgRes.data || []).map(mapEmergencyRow);

  const policeUnits = agencies
    .filter(a => a.type === 'Police')
    .map(a => ({
      id: a.code,
      agencyUuid: a.agency_id,
      station: a.name,
      coords: [Number(a.latitude || 30.7431), Number(a.longitude || 76.7790)],
      officer: a.contact_number || 'Station Duty Officer',
      unitsAvailable: a.units_available,
      activeCase: a.active_case || 'Routine Patrol',
      destination: a.destination || 'Sector Patrol',
      eta: a.eta || '--',
      status: a.status,
    }));

  const fireStations = agencies
    .filter(a => a.type === 'Fire')
    .map(a => ({
      id: a.code,
      agencyUuid: a.agency_id,
      station: a.name,
      coords: [Number(a.latitude || 30.7410), Number(a.longitude || 76.7820)],
      trucksAvailable: a.units_available,
      firefighters: a.personnel_count,
      currentIncident: a.active_case || 'Standby Readiness',
      destination: a.destination || 'Fire Station Base',
      eta: a.eta || '--',
      status: a.status,
    }));

  const notifications = (notifRes.data || []).map(n => ({
    id: n.notification_id,
    time: new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    text: n.message,
    type: n.type || 'info',
  }));

  const hospitalRequests = reqRes.error ? [] : (reqRes.data || []).map(mapHospitalRequestRow);

  return {
    hospitals,
    ambulances,
    policeUnits,
    fireStations,
    emergencies,
    notifications,
    hospitalRequests,
  };
}

export async function createEmergencyInSupabase(reportData, userId, hospitals = []) {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase) return null;

  const coords =
    SECTOR_COORDS[reportData.sector] ||
    [30.7333 + (Math.random() - 0.5) * 0.03, 76.7794 + (Math.random() - 0.5) * 0.03];

  const rec = hospitals.length > 0 ? recommendHospitals(reportData, hospitals) : { primary: null };
  const nearestHospital = rec.primary;

  const { data, error } = await sosyncSupabase.rpc('submit_sosync_emergency', {
    p_reporter_name: reportData.fullName || 'Anonymous Citizen',
    p_reporter_phone: reportData.phone || '+91 99000 00000',
    p_type: reportData.emergencyType || 'Other Emergency',
    p_priority: reportData.priority || 'High',
    p_description: reportData.description || 'Emergency reported via SOSync portal.',
    p_address: reportData.location || '',
    p_sector: reportData.sector || 'Sector 22',
    p_latitude: coords[0],
    p_longitude: coords[1],
    p_required_hospital_id: nearestHospital?.hospitalUuid || null,
    p_nearest_hospital_name: nearestHospital?.name || null,
  });

  if (error) throw error;

  return {
    id: data.code,
    emergencyUuid: data.emergency_id,
    requesterId: userId || null,
    reporterName: reportData.fullName || 'Anonymous Citizen',
    reporterPhone: reportData.phone || '+91 99000 00000',
    type: reportData.emergencyType || 'Other Emergency',
    sector: reportData.sector || 'Sector 22',
    address: reportData.location || '',
    coords,
    priority: reportData.priority || 'High',
    description: reportData.description || '',
    reportedTime: data.reported_at,
    assignedAmbulance: null,
    assignedPolice: null,
    nearestHospital: nearestHospital?.name || '',
    requiredHospitalId: nearestHospital?.hospitalUuid || null,
    status: data.status || 'Open',
    responseTime: 'Pending',
  };
}

export async function updateEmergencyInSupabase(emergencyUuid, updates, userId) {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase || !emergencyUuid) return null;

  const dbPatch = {};
  if (updates.status !== undefined) dbPatch.status = updates.status;
  if (updates.priority !== undefined) dbPatch.priority = updates.priority;
  if (updates.assignedAmbulance !== undefined) dbPatch.assigned_ambulance_code = updates.assignedAmbulance;
  if (updates.assignedPolice !== undefined) dbPatch.assigned_police_code = updates.assignedPolice;
  if (updates.nearestHospital !== undefined) dbPatch.nearest_hospital_name = updates.nearestHospital;

  const { data, error } = await sosyncSupabase
    .from('emergencies')
    .update(dbPatch)
    .eq('emergency_id', emergencyUuid)
    .select('*')
    .single();

  if (error) throw error;

  if (updates.status) {
    await sosyncSupabase.from('status_history').insert({
      emergency_id: emergencyUuid,
      changed_by: userId || null,
      step: updates.status,
      status: updates.status,
      note: updates.note || `Status updated to ${updates.status}`,
    });
  }

  return mapEmergencyRow(data);
}

export async function fetchEmergencyStatusHistory(emergencyUuid) {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase || !emergencyUuid) return [];
  const { data, error } = await sosyncSupabase
    .from('status_history')
    .select('*')
    .eq('emergency_id', emergencyUuid)
    .order('created_at', { ascending: true });

  if (error) return [];
  return (data || []).map(item => ({
    id: item.history_id,
    step: item.step,
    status: item.status,
    note: item.note,
    timestamp: new Date(item.created_at).toLocaleTimeString(),
  }));
}

export async function createHospitalRequestInSupabase({ incidentId, hospitalId, notes, userId, hospitals = [], emergencies = [] }) {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase || !userId) return null;

  const hosp = hospitals.find(h => h.id === hospitalId || h.hospitalUuid === hospitalId);
  const emg = incidentId ? emergencies.find(e => e.id === incidentId || e.emergencyUuid === incidentId) : null;
  if (!hosp?.hospitalUuid) throw new Error('Target hospital record not found in Supabase.');

  const code = `REQ-${Date.now().toString().slice(-6)}`;
  const { data, error } = await sosyncSupabase
    .from('hospital_requests')
    .insert({
      code,
      emergency_id: emg?.emergencyUuid || null,
      hospital_id: hosp.hospitalUuid,
      requester_id: userId,
      status: 'Pending',
      notes: notes || '',
    })
    .select('*, medical_facilities(code, name), emergencies(code)')
    .single();

  if (error) throw error;
  return mapHospitalRequestRow(data);
}

export async function updateHospitalRequestStatusInSupabase(requestUuid, status, userId) {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase || !requestUuid) return null;

  const { data, error } = await sosyncSupabase
    .from('hospital_requests')
    .update({
      status,
      reviewed_by: userId || null,
    })
    .eq('request_id', requestUuid)
    .select('*, medical_facilities(code, name), emergencies(code)')
    .single();

  if (error) throw error;
  return mapHospitalRequestRow(data);
}

export async function saveSimulatedRouteInSupabase({ emergencyUuid, ambulanceUuid, originCoords, destinationCoords }) {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase || !emergencyUuid) return null;

  const dLat = (destinationCoords[0] - originCoords[0]) * 111;
  const dLng = (destinationCoords[1] - originCoords[1]) * 96;
  const distanceKm = Number(Math.sqrt(dLat * dLat + dLng * dLng).toFixed(2));
  const estMin = Math.max(2, Math.round(distanceKm * 2.2));

  const { data, error } = await sosyncSupabase
    .from('routes')
    .insert({
      emergency_id: emergencyUuid,
      ambulance_id: ambulanceUuid || null,
      start_latitude: originCoords[0],
      start_longitude: originCoords[1],
      end_latitude: destinationCoords[0],
      end_longitude: destinationCoords[1],
      distance_km: distanceKm,
      estimated_time: `${estMin} Min`,
      is_simulated: true,
    })
    .select('*')
    .single();

  if (error) return null;
  return data;
}

export function subscribeToSosyncRealtime(onRefresh) {
  if (!isSosyncSupabaseConfigured || !sosyncSupabase) return () => {};

  const channel = sosyncSupabase
    .channel('sosync-live-grid')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'emergencies' }, onRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'hospital_availability' }, onRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ambulances' }, onRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, onRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'hospital_requests' }, onRefresh)
    .subscribe();

  return () => {
    sosyncSupabase.removeChannel(channel);
  };
}
