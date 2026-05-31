const API_BASE = '/api/oilpress';

export interface SimulationState {
  water_flow: number;
  hammer_weight: number;
  total_oil: number;
  cycle_count: number;
  cake_integrity: number;
  total_energy: number;
}

export interface Snapshot {
  id: number;
  water_flow: number;
  hammer_weight: number;
  wheel_speed: number;
  impact_force: number;
  impact_energy: number;
  oil_yield: number;
  total_oil: number;
  cycle_count: number;
  rebound_coefficient: number;
  cake_integrity: number;
  effective_efficiency: number;
  optimal_frequency: number;
  is_overloaded: number;
  timestamp: string;
}

export interface HydraulicParam {
  id: number;
  water_flow: number;
  hammer_weight: number;
  water_wheel_radius: number;
  hammer_drop_height: number;
  impact_force?: number;
  impact_energy?: number;
  created_at: string;
}

export interface EfficiencyAnalysis {
  overall: {
    avg_force: number;
    avg_energy: number;
    avg_efficiency: number;
    overload_count: number;
    total_count: number;
  };
  optimalSettings: Array<{
    water_flow: number;
    hammer_weight: number;
    avg_eff: number;
    avg_yield: number;
    count: number;
  }>;
}

export interface OilTrendRecord {
  id: number;
  timestamp: string;
  water_flow: number;
  hammer_weight: number;
  impact_force: number;
  impact_energy: number;
  oil_yield: number;
  total_oil: number;
  effective_efficiency: number;
  cycle_count: number;
  is_overloaded: number;
}

export interface OilTrendData {
  records: OilTrendRecord[];
  cumulativeOil: number[];
}

export interface FrequencyDataPoint {
  water_flow: number;
  avg_cycle_duration: number;
  avg_frequency: number;
  avg_rebound: number;
  avg_efficiency: number;
  avg_yield: number;
  avg_force: number;
  count: number;
}

export interface FrequencyAnalysis {
  frequencyData: FrequencyDataPoint[];
  optimalFrequency: number;
  optimalFlow: number;
}

export interface EnergyEfficiencyRecord {
  id: number;
  impact_energy: number;
  oil_yield: number;
  effective_efficiency: number;
  water_flow: number;
  hammer_weight: number;
  energy_efficiency_ratio: number;
}

export interface EnergyEfficiencyData {
  records: EnergyEfficiencyRecord[];
  avgEnergyEfficiency: number;
  totalEnergy: number;
  totalOil: number;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  const data = (await response.json()) as ApiResponse<T>;
  
  if (!data.success) {
    throw new Error(data.error || 'API request failed');
  }
  
  return data.data;
}

export async function getState(): Promise<SimulationState> {
  return request<SimulationState>(`${API_BASE}/state`);
}

export async function updateState(params: Partial<SimulationState>): Promise<SimulationState> {
  return request<SimulationState>(`${API_BASE}/state`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function createSnapshot(params: {
  water_flow: number;
  hammer_weight: number;
  wheel_speed: number;
  impact_force: number;
  impact_energy: number;
  oil_yield: number;
  total_oil: number;
  cycle_count: number;
  rebound_coefficient: number;
  cake_integrity: number;
  effective_efficiency: number;
  optimal_frequency: number;
  is_overloaded: boolean;
}): Promise<Snapshot> {
  return request<Snapshot>(`${API_BASE}/snapshot`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function getSnapshots(limit = 20, offset = 0): Promise<{ snapshots: Snapshot[]; total: number }> {
  return request<{ snapshots: Snapshot[]; total: number }>(
    `${API_BASE}/snapshots?limit=${limit}&offset=${offset}`
  );
}

export async function resetSimulation(): Promise<SimulationState> {
  return request<SimulationState>(`${API_BASE}/reset`, {
    method: 'POST',
  });
}

export async function getParams(limit = 10): Promise<HydraulicParam[]> {
  return request<HydraulicParam[]>(`${API_BASE}/params?limit=${limit}`);
}

export async function getEfficiencyAnalysis(): Promise<EfficiencyAnalysis> {
  return request<EfficiencyAnalysis>(`${API_BASE}/efficiency-analysis`);
}

export async function getOilTrend(limit = 50): Promise<OilTrendData> {
  return request<OilTrendData>(`${API_BASE}/oil-trend?limit=${limit}`);
}

export async function getFrequencyAnalysis(): Promise<FrequencyAnalysis> {
  return request<FrequencyAnalysis>(`${API_BASE}/frequency-analysis`);
}

export async function getEnergyEfficiency(limit = 100): Promise<EnergyEfficiencyData> {
  return request<EnergyEfficiencyData>(`${API_BASE}/energy-efficiency?limit=${limit}`);
}
