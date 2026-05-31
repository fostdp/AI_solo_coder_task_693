export interface SimulationParams {
  waterFlow: number;
  hammerWeight: number;
  wheelRadius: number;
  dropHeight: number;
}

export interface SimulationResult {
  wheelAngularVelocity: number;
  wheelSpeed: number;
  impactForce: number;
  impactEnergy: number;
  oilYield: number;
  cycleDuration: number;
  reboundCoefficient: number;
  cakeIntegrity: number;
  effectiveEfficiency: number;
  optimalFrequency: number;
  isOverloaded: boolean;
}

export interface ImpactRecord {
  timestamp: number;
  impactForce: number;
  impactEnergy: number;
  oilYield: number;
  cakeIntegrity: number;
  reboundCoefficient: number;
  cycleDuration: number;
  isOverloaded: boolean;
}

export const GRAVITY = 9.8;
export const WATER_DENSITY = 1000;
export const EFFICIENCY = 0.75;
export const OIL_EXTRACTION_COEFFICIENT = 0.008;
export const MIN_FLOW = 1;
export const MAX_FLOW = 100;
export const MIN_WEIGHT = 10;
export const MAX_WEIGHT = 200;

export const IMPACT_TIME = 0.05;
export const OIL_REBOUND_TIME = 0.3;
export const CAKE_YIELD_STRENGTH = 50000;
export const CAKE_BREAKING_THRESHOLD = 80000;
export const CAKE_DAMAGE_RECOVERY_RATE = 0.1;
export const OPTIMAL_IMPACT_INTERVAL = 0.8;
export const MAX_REBOUND_COEFFICIENT = 0.85;
export const MIN_REBOUND_COEFFICIENT = 0.2;
export const MAX_IMPACT_HISTORY = 100;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

class WaterWheelModule {
  private wheelRadius: number;
  private gravity: number = GRAVITY;
  private waterDensity: number = WATER_DENSITY;
  private efficiency: number = EFFICIENCY;

  constructor(wheelRadius: number) {
    this.wheelRadius = wheelRadius;
  }

  calculateTorque(waterFlow: number): number {
    const flowRate = waterFlow / 100;
    const velocity = Math.sqrt(2 * this.gravity * 0.5);
    const massFlowRate = this.waterDensity * flowRate * 0.1;
    const force = massFlowRate * velocity;
    const torque = force * this.wheelRadius * this.efficiency;
    return torque;
  }

  calculateAngularVelocity(waterFlow: number, hammerWeight: number): number {
    const torque = this.calculateTorque(waterFlow);
    const momentOfInertia = 0.5 * hammerWeight * this.wheelRadius * this.wheelRadius + 50;
    const angularAcceleration = torque / momentOfInertia;
    const maxAngularVelocity = Math.sqrt(2 * angularAcceleration * Math.PI);
    const normalizedFlow = clamp(waterFlow, MIN_FLOW, MAX_FLOW) / MAX_FLOW;
    return maxAngularVelocity * normalizedFlow;
  }

  calculateRPM(angularVelocity: number): number {
    return (angularVelocity * 60) / (2 * Math.PI);
  }

  getWheelRadius(): number {
    return this.wheelRadius;
  }
}

class ImpactModule {
  private dropHeight: number;
  private gravity: number = GRAVITY;
  private impactTime: number = IMPACT_TIME;

  constructor(dropHeight: number) {
    this.dropHeight = dropHeight;
  }

  calculateImpactVelocity(): number {
    return Math.sqrt(2 * this.gravity * this.dropHeight);
  }

  calculateImpactForce(hammerWeight: number, wheelSpeed: number): number {
    const gravityVelocity = this.calculateImpactVelocity();
    const wheelContribution = wheelSpeed * 0.3;
    const totalVelocity = gravityVelocity + wheelContribution;
    const momentum = hammerWeight * totalVelocity;
    const force = momentum / this.impactTime;
    return force;
  }

  calculateImpactEnergy(hammerWeight: number, wheelSpeed: number): number {
    const gravityVelocity = this.calculateImpactVelocity();
    const wheelContribution = wheelSpeed * 0.3;
    const totalVelocity = gravityVelocity + wheelContribution;
    const kineticEnergy = 0.5 * hammerWeight * totalVelocity * totalVelocity;
    return kineticEnergy;
  }

  calculateCycleDuration(waterFlow: number): number {
    return 2000 + (100 - waterFlow) * 30;
  }

  calculateImpactFrequency(cycleDuration: number): number {
    return 1000 / cycleDuration;
  }

  getDropHeight(): number {
    return this.dropHeight;
  }
}

class OilCakeModule {
  private yieldStrength: number = CAKE_YIELD_STRENGTH;
  private breakingThreshold: number = CAKE_BREAKING_THRESHOLD;
  private damageRecoveryRate: number = CAKE_DAMAGE_RECOVERY_RATE;
  private optimalImpactInterval: number = OPTIMAL_IMPACT_INTERVAL;
  private maxReboundCoefficient: number = MAX_REBOUND_COEFFICIENT;
  private minReboundCoefficient: number = MIN_REBOUND_COEFFICIENT;
  private oilExtractionCoefficient: number = OIL_EXTRACTION_COEFFICIENT;

  calculateReboundCoefficient(cycleDuration: number): number {
    const cycleSeconds = cycleDuration / 1000;
    const ratio = this.optimalImpactInterval / cycleSeconds;
    
    if (ratio <= 1) {
      return this.maxReboundCoefficient;
    }
    
    const decay = Math.exp(-(ratio - 1) * 0.5);
    return clamp(
      this.minReboundCoefficient + (this.maxReboundCoefficient - this.minReboundCoefficient) * decay,
      this.minReboundCoefficient,
      this.maxReboundCoefficient
    );
  }

  calculateCakeIntegrity(impactForce: number, currentIntegrity: number = 1.0): number {
    if (impactForce <= this.yieldStrength) {
      return Math.min(1.0, currentIntegrity + this.damageRecoveryRate);
    }
    
    const normalizedDamage = (impactForce - this.yieldStrength) / (this.breakingThreshold - this.yieldStrength);
    const damage = normalizedDamage * 0.3;
    
    return clamp(currentIntegrity - damage, 0, 1);
  }

  calculateOptimalFrequency(hammerWeight: number): number {
    const baseInterval = this.optimalImpactInterval + (200 - hammerWeight) * 0.002;
    return 1000 / baseInterval;
  }

  calculateOilYield(
    impactForce: number,
    hammerWeight: number,
    cycleDuration: number,
    cakeIntegrity: number = 1.0
  ): { yield: number; effectiveEfficiency: number; isOverloaded: boolean } {
    const reboundCoeff = this.calculateReboundCoefficient(cycleDuration);
    const isOverloaded = impactForce > this.breakingThreshold;
    
    let forceEfficiency: number;
    if (impactForce <= this.yieldStrength) {
      const normalizedForce = impactForce / this.yieldStrength;
      forceEfficiency = 0.5 + 0.5 * Math.pow(normalizedForce, 0.7);
    } else if (impactForce <= this.breakingThreshold) {
      const normalizedBeyond = (impactForce - this.yieldStrength) / (this.breakingThreshold - this.yieldStrength);
      forceEfficiency = 1.0 - 0.3 * Math.pow(normalizedBeyond, 1.5);
    } else {
      const normalizedBreaking = (impactForce - this.breakingThreshold) / this.breakingThreshold;
      forceEfficiency = 0.7 * Math.exp(-normalizedBreaking * 2);
    }
    
    const reboundEfficiency = reboundCoeff / this.maxReboundCoefficient;
    const cakeEfficiency = 0.3 + 0.7 * cakeIntegrity;
    
    const normalizedWeight = clamp(hammerWeight, MIN_WEIGHT, MAX_WEIGHT) / MAX_WEIGHT;
    const normalizedForce = impactForce / 10000;
    
    const baseYield = normalizedForce * normalizedWeight * this.oilExtractionCoefficient * 100;
    const effectiveEfficiency = forceEfficiency * reboundEfficiency * cakeEfficiency;
    const finalYield = Math.max(0, baseYield * effectiveEfficiency);
    
    return {
      yield: finalYield,
      effectiveEfficiency,
      isOverloaded,
    };
  }

  getYieldStrength(): number {
    return this.yieldStrength;
  }

  getBreakingThreshold(): number {
    return this.breakingThreshold;
  }
}

class AncientOilPress {
  private waterWheel: WaterWheelModule;
  private impact: ImpactModule;
  private oilCake: OilCakeModule;
  private impactHistory: ImpactRecord[] = [];
  private totalEnergy: number = 0;
  private totalOil: number = 0;
  private cycleCount: number = 0;
  private currentCakeIntegrity: number = 1.0;

  constructor(params: SimulationParams) {
    this.waterWheel = new WaterWheelModule(params.wheelRadius);
    this.impact = new ImpactModule(params.dropHeight);
    this.oilCake = new OilCakeModule();
  }

  simulate(params: SimulationParams): SimulationResult {
    const waterFlow = clamp(params.waterFlow, MIN_FLOW, MAX_FLOW);
    const hammerWeight = clamp(params.hammerWeight, MIN_WEIGHT, MAX_WEIGHT);
    
    const wheelAngularVelocity = this.waterWheel.calculateAngularVelocity(waterFlow, hammerWeight);
    const wheelSpeed = this.waterWheel.calculateRPM(wheelAngularVelocity);
    const impactForce = this.impact.calculateImpactForce(hammerWeight, wheelSpeed);
    const impactEnergy = this.impact.calculateImpactEnergy(hammerWeight, wheelSpeed);
    const cycleDuration = this.impact.calculateCycleDuration(waterFlow);
    const reboundCoefficient = this.oilCake.calculateReboundCoefficient(cycleDuration);
    const cakeIntegrity = this.oilCake.calculateCakeIntegrity(impactForce, this.currentCakeIntegrity);
    
    const oilResult = this.oilCake.calculateOilYield(impactForce, hammerWeight, cycleDuration, cakeIntegrity);
    const optimalFrequency = this.oilCake.calculateOptimalFrequency(hammerWeight);

    this.currentCakeIntegrity = cakeIntegrity;

    return {
      wheelAngularVelocity,
      wheelSpeed,
      impactForce,
      impactEnergy,
      oilYield: oilResult.yield,
      cycleDuration,
      reboundCoefficient,
      cakeIntegrity,
      effectiveEfficiency: oilResult.effectiveEfficiency,
      optimalFrequency,
      isOverloaded: oilResult.isOverloaded,
    };
  }

  recordImpact(result: SimulationResult): ImpactRecord {
    const record: ImpactRecord = {
      timestamp: Date.now(),
      impactForce: result.impactForce,
      impactEnergy: result.impactEnergy,
      oilYield: result.oilYield,
      cakeIntegrity: result.cakeIntegrity,
      reboundCoefficient: result.reboundCoefficient,
      cycleDuration: result.cycleDuration,
      isOverloaded: result.isOverloaded,
    };

    this.impactHistory.push(record);
    if (this.impactHistory.length > MAX_IMPACT_HISTORY) {
      this.impactHistory.shift();
    }

    this.totalEnergy += result.impactEnergy;
    this.totalOil += result.oilYield;
    this.cycleCount += 1;

    return record;
  }

  getImpactHistory(): ImpactRecord[] {
    return [...this.impactHistory];
  }

  getImpactFrequency(): number {
    if (this.impactHistory.length < 2) return 0;
    const recent = this.impactHistory.slice(-10);
    const intervals: number[] = [];
    for (let i = 1; i < recent.length; i++) {
      intervals.push(recent[i].timestamp - recent[i - 1].timestamp);
    }
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    return 1000 / avgInterval;
  }

  getAverageEfficiency(): number {
    if (this.impactHistory.length === 0) return 0;
    const total = this.impactHistory.reduce((sum, r) => {
      const eff = (r.oilYield * 10000) / Math.max(1, r.impactEnergy);
      return sum + eff;
    }, 0);
    return total / this.impactHistory.length;
  }

  getTotalEnergy(): number {
    return this.totalEnergy;
  }

  getTotalOil(): number {
    return this.totalOil;
  }

  getCycleCount(): number {
    return this.cycleCount;
  }

  getCakeIntegrity(): number {
    return this.currentCakeIntegrity;
  }

  setCakeIntegrity(value: number): void {
    this.currentCakeIntegrity = clamp(value, 0, 1);
  }

  reset(): void {
    this.impactHistory = [];
    this.totalEnergy = 0;
    this.totalOil = 0;
    this.cycleCount = 0;
    this.currentCakeIntegrity = 1.0;
  }

  getModules(): {
    waterWheel: WaterWheelModule;
    impact: ImpactModule;
    oilCake: OilCakeModule;
  } {
    return {
      waterWheel: this.waterWheel,
      impact: this.impact,
      oilCake: this.oilCake,
    };
  }
}

export { AncientOilPress, WaterWheelModule, ImpactModule, OilCakeModule };

export function calculateWaterWheelTorque(waterFlow: number, wheelRadius: number): number {
  const module = new WaterWheelModule(wheelRadius);
  return module.calculateTorque(waterFlow);
}

export function calculateWheelAngularVelocity(waterFlow: number, wheelRadius: number, hammerWeight: number): number {
  const module = new WaterWheelModule(wheelRadius);
  return module.calculateAngularVelocity(waterFlow, hammerWeight);
}

export function calculateWheelRPM(angularVelocity: number): number {
  const module = new WaterWheelModule(1.5);
  return module.calculateRPM(angularVelocity);
}

export function calculateImpactVelocity(dropHeight: number): number {
  const module = new ImpactModule(dropHeight);
  return module.calculateImpactVelocity();
}

export function calculateImpactForce(hammerWeight: number, dropHeight: number, wheelSpeed: number): number {
  const module = new ImpactModule(dropHeight);
  return module.calculateImpactForce(hammerWeight, wheelSpeed);
}

export function calculateImpactEnergy(hammerWeight: number, dropHeight: number, wheelSpeed: number): number {
  const module = new ImpactModule(dropHeight);
  return module.calculateImpactEnergy(hammerWeight, wheelSpeed);
}

export function calculateReboundCoefficient(cycleDuration: number): number {
  const module = new OilCakeModule();
  return module.calculateReboundCoefficient(cycleDuration);
}

export function calculateCakeIntegrity(impactForce: number, currentIntegrity: number = 1.0): number {
  const module = new OilCakeModule();
  return module.calculateCakeIntegrity(impactForce, currentIntegrity);
}

export function calculateOptimalFrequency(hammerWeight: number): number {
  const module = new OilCakeModule();
  return module.calculateOptimalFrequency(hammerWeight);
}

export function calculateOilYield(
  impactForce: number,
  hammerWeight: number,
  cycleDuration: number,
  cakeIntegrity: number = 1.0
): { yield: number; effectiveEfficiency: number; isOverloaded: boolean } {
  const module = new OilCakeModule();
  return module.calculateOilYield(impactForce, hammerWeight, cycleDuration, cakeIntegrity);
}

export function simulate(
  params: SimulationParams,
  currentCakeIntegrity: number = 1.0
): SimulationResult {
  const press = new AncientOilPress(params);
  press.setCakeIntegrity(currentCakeIntegrity);
  return press.simulate(params);
}

export const PHYSICAL_CONSTANTS = {
  GRAVITY,
  WATER_DENSITY,
  EFFICIENCY,
  OIL_EXTRACTION_COEFFICIENT,
  MIN_FLOW,
  MAX_FLOW,
  MIN_WEIGHT,
  MAX_WEIGHT,
  IMPACT_TIME,
  OIL_REBOUND_TIME,
  CAKE_YIELD_STRENGTH,
  CAKE_BREAKING_THRESHOLD,
  CAKE_DAMAGE_RECOVERY_RATE,
  OPTIMAL_IMPACT_INTERVAL,
  MAX_REBOUND_COEFFICIENT,
  MIN_REBOUND_COEFFICIENT,
  MAX_IMPACT_HISTORY,
  DEFAULT_WHEEL_RADIUS: 1.5,
  DEFAULT_DROP_HEIGHT: 2.0,
};
