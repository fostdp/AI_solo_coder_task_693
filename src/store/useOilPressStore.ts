import { create } from 'zustand';
import { simulate, PHYSICAL_CONSTANTS, type SimulationResult } from '../lib/physics';
import { 
  getState, 
  updateState, 
  createSnapshot, 
  getSnapshots, 
  resetSimulation,
  type SimulationState,
  type Snapshot
} from '../lib/api';

interface OilPressState {
  waterFlow: number;
  hammerWeight: number;
  totalOil: number;
  cycleCount: number;
  cakeIntegrity: number;
  totalEnergy: number;
  simulationResult: SimulationResult | null;
  isRunning: boolean;
  wheelAngle: number;
  hammerPosition: number;
  isImpacting: boolean;
  oilDrops: Array<{ x: number; y: number; speed: number; size: number }>;
  vibration: number;
  snapshots: Snapshot[];
  snapshotsTotal: number;
  isLoading: boolean;
  error: string | null;
  cycleProgress: number;
}

interface OilPressActions {
  loadState: () => Promise<void>;
  setWaterFlow: (value: number) => void;
  setHammerWeight: (value: number) => void;
  toggleRunning: () => void;
  updateSimulation: (deltaTime: number) => void;
  takeSnapshot: () => Promise<void>;
  loadSnapshots: (limit?: number, offset?: number) => Promise<void>;
  reset: () => Promise<void>;
}

const initialResult = simulate({
  waterFlow: 50,
  hammerWeight: 50,
  wheelRadius: PHYSICAL_CONSTANTS.DEFAULT_WHEEL_RADIUS,
  dropHeight: PHYSICAL_CONSTANTS.DEFAULT_DROP_HEIGHT,
}, 1.0);

export const useOilPressStore = create<OilPressState & OilPressActions>((set, get) => ({
  waterFlow: 50,
  hammerWeight: 50,
  totalOil: 0,
  cycleCount: 0,
  cakeIntegrity: 1.0,
  totalEnergy: 0,
  simulationResult: initialResult,
  isRunning: false,
  wheelAngle: 0,
  hammerPosition: 0,
  isImpacting: false,
  oilDrops: [],
  vibration: 0,
  snapshots: [],
  snapshotsTotal: 0,
  isLoading: false,
  error: null,
  cycleProgress: 0,

  loadState: async () => {
    set({ isLoading: true, error: null });
    try {
      const state = await getState();
      const result = simulate({
        waterFlow: state.water_flow,
        hammerWeight: state.hammer_weight,
        wheelRadius: PHYSICAL_CONSTANTS.DEFAULT_WHEEL_RADIUS,
        dropHeight: PHYSICAL_CONSTANTS.DEFAULT_DROP_HEIGHT,
      }, state.cake_integrity ?? 1.0);
      set({
        waterFlow: state.water_flow,
        hammerWeight: state.hammer_weight,
        totalOil: state.total_oil,
        cycleCount: state.cycle_count,
        cakeIntegrity: state.cake_integrity ?? 1.0,
        totalEnergy: state.total_energy ?? 0,
        simulationResult: result,
        isLoading: false,
      });
    } catch (error) {
      set({ error: 'Failed to load state', isLoading: false });
      console.error('Load state error:', error);
    }
  },

  setWaterFlow: (value: number) => {
    const clampedValue = Math.max(PHYSICAL_CONSTANTS.MIN_FLOW, Math.min(PHYSICAL_CONSTANTS.MAX_FLOW, value));
    const result = simulate({
      waterFlow: clampedValue,
      hammerWeight: get().hammerWeight,
      wheelRadius: PHYSICAL_CONSTANTS.DEFAULT_WHEEL_RADIUS,
      dropHeight: PHYSICAL_CONSTANTS.DEFAULT_DROP_HEIGHT,
    }, get().cakeIntegrity);
    set({ waterFlow: clampedValue, simulationResult: result });
    updateState({ water_flow: clampedValue }).catch(console.error);
  },

  setHammerWeight: (value: number) => {
    const clampedValue = Math.max(PHYSICAL_CONSTANTS.MIN_WEIGHT, Math.min(PHYSICAL_CONSTANTS.MAX_WEIGHT, value));
    const result = simulate({
      waterFlow: get().waterFlow,
      hammerWeight: clampedValue,
      wheelRadius: PHYSICAL_CONSTANTS.DEFAULT_WHEEL_RADIUS,
      dropHeight: PHYSICAL_CONSTANTS.DEFAULT_DROP_HEIGHT,
    }, get().cakeIntegrity);
    set({ hammerWeight: clampedValue, simulationResult: result });
    updateState({ hammer_weight: clampedValue }).catch(console.error);
  },

  toggleRunning: () => {
    set({ isRunning: !get().isRunning });
  },

  updateSimulation: (deltaTime: number) => {
    const state = get();
    if (!state.isRunning || !state.simulationResult) return;

    const { wheelAngularVelocity, oilYield, cycleDuration, impactEnergy, cakeIntegrity: newCakeIntegrity } = state.simulationResult;
    
    const newWheelAngle = (state.wheelAngle + wheelAngularVelocity * deltaTime) % (Math.PI * 2);
    const newCycleProgress = (state.cycleProgress + deltaTime * 1000 / cycleDuration) % 1;
    
    const hammerUpPhase = newCycleProgress < 0.6;
    const newHammerPosition = hammerUpPhase 
      ? Math.sin(newCycleProgress * Math.PI / 0.6) 
      : Math.sin((1 - newCycleProgress) * Math.PI / 0.4) * 0.3;

    const wasImpacting = state.isImpacting;
    const nowImpacting = newCycleProgress >= 0.6 && newCycleProgress < 0.65;
    const justImpacted = !wasImpacting && nowImpacting;

    let newTotalOil = state.totalOil;
    let newCycleCount = state.cycleCount;
    let newVibration = state.vibration;
    let newOilDrops = [...state.oilDrops];
    let newTotalEnergy = state.totalEnergy;
    let newCakeInt = state.cakeIntegrity;

    if (justImpacted) {
      const result = simulate({
        waterFlow: state.waterFlow,
        hammerWeight: state.hammerWeight,
        wheelRadius: PHYSICAL_CONSTANTS.DEFAULT_WHEEL_RADIUS,
        dropHeight: PHYSICAL_CONSTANTS.DEFAULT_DROP_HEIGHT,
      }, newCakeInt);

      newTotalOil += result.oilYield;
      newCycleCount += 1;
      newTotalEnergy += result.impactEnergy;
      newCakeInt = result.cakeIntegrity;
      newVibration = 1;
      
      const dropCount = 5 + Math.floor(result.oilYield / 3);
      for (let i = 0; i < dropCount; i++) {
        newOilDrops.push({
          x: 480 + Math.random() * 80,
          y: 320,
          speed: 50 + Math.random() * 100,
          size: 2 + Math.random() * 4,
        });
      }

      set({ simulationResult: result });

      updateState({ 
        total_oil: newTotalOil, 
        cycle_count: newCycleCount,
        cake_integrity: newCakeInt,
        total_energy: newTotalEnergy
      }).catch(console.error);
    } else {
      newVibration = Math.max(0, state.vibration - deltaTime * 3);
    }

    newOilDrops = newOilDrops
      .map(drop => ({
        ...drop,
        y: drop.y + drop.speed * deltaTime,
        speed: drop.speed + 200 * deltaTime,
      }))
      .filter(drop => drop.y < 450);

    set({
      wheelAngle: newWheelAngle,
      cycleProgress: newCycleProgress,
      hammerPosition: newHammerPosition,
      isImpacting: nowImpacting,
      totalOil: newTotalOil,
      cycleCount: newCycleCount,
      cakeIntegrity: newCakeInt,
      totalEnergy: newTotalEnergy,
      vibration: newVibration,
      oilDrops: newOilDrops,
    });
  },

  takeSnapshot: async () => {
    const state = get();
    if (!state.simulationResult) return;
    
    set({ isLoading: true, error: null });
    try {
      await createSnapshot({
        water_flow: state.waterFlow,
        hammer_weight: state.hammerWeight,
        wheel_speed: state.simulationResult.wheelSpeed,
        impact_force: state.simulationResult.impactForce,
        impact_energy: state.simulationResult.impactEnergy,
        oil_yield: state.simulationResult.oilYield,
        total_oil: state.totalOil,
        cycle_count: state.cycleCount,
        rebound_coefficient: state.simulationResult.reboundCoefficient,
        cake_integrity: state.simulationResult.cakeIntegrity,
        effective_efficiency: state.simulationResult.effectiveEfficiency,
        optimal_frequency: state.simulationResult.optimalFrequency,
        is_overloaded: state.simulationResult.isOverloaded,
      });
      await get().loadSnapshots();
      set({ isLoading: false });
    } catch (error) {
      set({ error: 'Failed to take snapshot', isLoading: false });
      console.error('Snapshot error:', error);
    }
  },

  loadSnapshots: async (limit = 20, offset = 0) => {
    set({ isLoading: true, error: null });
    try {
      const data = await getSnapshots(limit, offset);
      set({ 
        snapshots: data.snapshots, 
        snapshotsTotal: data.total, 
        isLoading: false 
      });
    } catch (error) {
      set({ error: 'Failed to load snapshots', isLoading: false });
      console.error('Load snapshots error:', error);
    }
  },

  reset: async () => {
    set({ isLoading: true, error: null });
    try {
      const state = await resetSimulation();
      const result = simulate({
        waterFlow: state.water_flow,
        hammerWeight: state.hammer_weight,
        wheelRadius: PHYSICAL_CONSTANTS.DEFAULT_WHEEL_RADIUS,
        dropHeight: PHYSICAL_CONSTANTS.DEFAULT_DROP_HEIGHT,
      }, state.cake_integrity ?? 1.0);
      set({
        waterFlow: state.water_flow,
        hammerWeight: state.hammer_weight,
        totalOil: state.total_oil,
        cycleCount: state.cycle_count,
        cakeIntegrity: state.cake_integrity ?? 1.0,
        totalEnergy: state.total_energy ?? 0,
        simulationResult: result,
        isRunning: false,
        wheelAngle: 0,
        hammerPosition: 0,
        isImpacting: false,
        oilDrops: [],
        vibration: 0,
        cycleProgress: 0,
        isLoading: false,
      });
    } catch (error) {
      set({ error: 'Failed to reset simulation', isLoading: false });
      console.error('Reset error:', error);
    }
  },
}));
