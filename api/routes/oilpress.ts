import express, { type Request, type Response } from 'express';
import db from '../db.js';

const router = express.Router();

interface SimulationState {
  water_flow: number;
  hammer_weight: number;
  total_oil: number;
  cycle_count: number;
  cake_integrity: number;
  total_energy: number;
}

interface Snapshot {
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

interface HydraulicParam {
  id: number;
  water_flow: number;
  hammer_weight: number;
  water_wheel_radius: number;
  hammer_drop_height: number;
  impact_force?: number;
  impact_energy?: number;
  created_at: string;
}

router.get('/state', (req: Request, res: Response) => {
  try {
    const state = db.prepare('SELECT * FROM simulation_state WHERE id = 1').get() as SimulationState;
    res.json({
      success: true,
      data: state,
    });
  } catch (error) {
    console.error('Failed to get state:', error);
    res.status(500).json({ success: false, error: 'Failed to get simulation state' });
  }
});

router.post('/state', (req: Request, res: Response) => {
  try {
    const { water_flow, hammer_weight, total_oil, cycle_count, cake_integrity, total_energy } = req.body;

    const currentState = db.prepare('SELECT * FROM simulation_state WHERE id = 1').get() as SimulationState;
    
    const newWaterFlow = water_flow !== undefined ? water_flow : currentState.water_flow;
    const newHammerWeight = hammer_weight !== undefined ? hammer_weight : currentState.hammer_weight;
    const newTotalOil = total_oil !== undefined ? total_oil : currentState.total_oil;
    const newCycleCount = cycle_count !== undefined ? cycle_count : currentState.cycle_count;
    const newCakeIntegrity = cake_integrity !== undefined ? cake_integrity : currentState.cake_integrity;
    const newTotalEnergy = total_energy !== undefined ? total_energy : currentState.total_energy;

    db.prepare(`
      UPDATE simulation_state 
      SET water_flow = ?, hammer_weight = ?, total_oil = ?, cycle_count = ?, 
          cake_integrity = ?, total_energy = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `).run(newWaterFlow, newHammerWeight, newTotalOil, newCycleCount, 
           newCakeIntegrity, newTotalEnergy);

    const updatedState = db.prepare('SELECT * FROM simulation_state WHERE id = 1').get() as SimulationState;

    db.prepare(`
      INSERT INTO hydraulic_params (water_flow, hammer_weight, water_wheel_radius, hammer_drop_height)
      VALUES (?, ?, 1.5, 2.0)
    `).run(newWaterFlow, newHammerWeight);

    res.json({
      success: true,
      data: updatedState,
    });
  } catch (error) {
    console.error('Failed to update state:', error);
    res.status(500).json({ success: false, error: 'Failed to update simulation state' });
  }
});

router.post('/snapshot', (req: Request, res: Response) => {
  try {
    const { 
      water_flow, 
      hammer_weight, 
      wheel_speed, 
      impact_force, 
      impact_energy = 0,
      oil_yield, 
      total_oil, 
      cycle_count,
      rebound_coefficient = 0.85,
      cake_integrity = 1.0,
      effective_efficiency = 1.0,
      optimal_frequency = 1.25,
      is_overloaded = 0
    } = req.body;

    const info = db.prepare(`
      INSERT INTO press_snapshots (
        water_flow, hammer_weight, wheel_speed, impact_force, impact_energy,
        oil_yield, total_oil, cycle_count, rebound_coefficient, cake_integrity,
        effective_efficiency, optimal_frequency, is_overloaded
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      water_flow, hammer_weight, wheel_speed, impact_force, impact_energy,
      oil_yield, total_oil, cycle_count, rebound_coefficient, cake_integrity,
      effective_efficiency, optimal_frequency, is_overloaded ? 1 : 0
    );

    const snapshot = db.prepare('SELECT * FROM press_snapshots WHERE id = ?').get(info.lastInsertRowid) as Snapshot;

    res.json({
      success: true,
      data: snapshot,
    });
  } catch (error) {
    console.error('Failed to create snapshot:', error);
    res.status(500).json({ success: false, error: 'Failed to create snapshot' });
  }
});

router.get('/snapshots', (req: Request, res: Response) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    const snapshots = db.prepare(`
      SELECT * FROM press_snapshots 
      ORDER BY timestamp DESC 
      LIMIT ? OFFSET ?
    `).all(Number(limit), Number(offset)) as Snapshot[];

    const total = db.prepare('SELECT COUNT(*) as count FROM press_snapshots').get() as { count: number };

    res.json({
      success: true,
      data: {
        snapshots,
        total: total.count,
      },
    });
  } catch (error) {
    console.error('Failed to get snapshots:', error);
    res.status(500).json({ success: false, error: 'Failed to get snapshots' });
  }
});

router.post('/reset', (req: Request, res: Response) => {
  try {
    db.prepare(`
      UPDATE simulation_state 
      SET water_flow = 50, hammer_weight = 50, total_oil = 0, cycle_count = 0, 
          cake_integrity = 1.0, total_energy = 0, updated_at = CURRENT_TIMESTAMP 
      WHERE id = 1
    `).run();
    
    const state = db.prepare('SELECT * FROM simulation_state WHERE id = 1').get() as SimulationState;

    res.json({
      success: true,
      data: state,
    });
  } catch (error) {
    console.error('Failed to reset state:', error);
    res.status(500).json({ success: false, error: 'Failed to reset simulation' });
  }
});

router.get('/params', (req: Request, res: Response) => {
  try {
    const { limit = 10 } = req.query;
    const params = db.prepare(`
      SELECT * FROM hydraulic_params 
      ORDER BY created_at DESC 
      LIMIT ?
    `).all(Number(limit)) as HydraulicParam[];

    res.json({
      success: true,
      data: params,
    });
  } catch (error) {
    console.error('Failed to get params:', error);
    res.status(500).json({ success: false, error: 'Failed to get hydraulic params' });
  }
});

router.get('/efficiency-analysis', (req: Request, res: Response) => {
  try {
    const data = db.prepare(`
      SELECT 
        AVG(impact_force) as avg_force,
        AVG(impact_energy) as avg_energy,
        AVG(effective_efficiency) as avg_efficiency,
        SUM(CASE WHEN is_overloaded = 1 THEN 1 ELSE 0 END) as overload_count,
        COUNT(*) as total_count
      FROM press_snapshots
    `).get() as {
      avg_force: number;
      avg_energy: number;
      avg_efficiency: number;
      overload_count: number;
      total_count: number;
    };

    const optimalData = db.prepare(`
      SELECT 
        water_flow,
        hammer_weight,
        AVG(effective_efficiency) as avg_eff,
        AVG(oil_yield) as avg_yield,
        COUNT(*) as count
      FROM press_snapshots
      GROUP BY water_flow, hammer_weight
      ORDER BY avg_eff DESC
      LIMIT 5
    `).all() as Array<{
      water_flow: number;
      hammer_weight: number;
      avg_eff: number;
      avg_yield: number;
      count: number;
    }>;

    res.json({
      success: true,
      data: {
        overall: data,
        optimalSettings: optimalData,
      },
    });
  } catch (error) {
    console.error('Failed to get efficiency analysis:', error);
    res.status(500).json({ success: false, error: 'Failed to get efficiency analysis' });
  }
});

router.get('/oil-trend', (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query;
    
    const trendData = db.prepare(`
      SELECT 
        id,
        timestamp,
        water_flow,
        hammer_weight,
        impact_force,
        impact_energy,
        oil_yield,
        total_oil,
        effective_efficiency,
        cycle_count,
        is_overloaded
      FROM press_snapshots
      ORDER BY timestamp ASC
      LIMIT ?
    `).all(Number(limit)) as Array<{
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
    }>;

    const cumulativeOil = trendData.reduce((acc, curr) => {
      acc.push(curr.total_oil);
      return acc;
    }, [] as number[]);

    res.json({
      success: true,
      data: {
        records: trendData,
        cumulativeOil,
      },
    });
  } catch (error) {
    console.error('Failed to get oil trend:', error);
    res.status(500).json({ success: false, error: 'Failed to get oil production trend' });
  }
});

router.get('/frequency-analysis', (req: Request, res: Response) => {
  try {
    const frequencyData = db.prepare(`
      SELECT 
        water_flow,
        AVG(2000 + (100 - water_flow) * 30) as avg_cycle_duration,
        AVG(1000.0 / (2000 + (100 - water_flow) * 30)) as avg_frequency,
        AVG(rebound_coefficient) as avg_rebound,
        AVG(effective_efficiency) as avg_efficiency,
        AVG(oil_yield) as avg_yield,
        AVG(impact_force) as avg_force,
        COUNT(*) as count
      FROM press_snapshots
      GROUP BY water_flow
      ORDER BY water_flow ASC
    `).all() as Array<{
      water_flow: number;
      avg_cycle_duration: number;
      avg_frequency: number;
      avg_rebound: number;
      avg_efficiency: number;
      avg_yield: number;
      avg_force: number;
      count: number;
    }>;

    const optimalPoint = frequencyData.reduce((best, curr) => {
      if (!best || curr.avg_efficiency > best.avg_efficiency) {
        return curr;
      }
      return best;
    }, null as typeof frequencyData[0] | null);

    res.json({
      success: true,
      data: {
        frequencyData,
        optimalFrequency: optimalPoint ? optimalPoint.avg_frequency : 1.25,
        optimalFlow: optimalPoint ? optimalPoint.water_flow : 50,
      },
    });
  } catch (error) {
    console.error('Failed to get frequency analysis:', error);
    res.status(500).json({ success: false, error: 'Failed to get frequency analysis' });
  }
});

router.get('/energy-efficiency', (req: Request, res: Response) => {
  try {
    const { limit = 100 } = req.query;
    
    const energyData = db.prepare(`
      SELECT 
        id,
        impact_energy,
        oil_yield,
        effective_efficiency,
        water_flow,
        hammer_weight,
        CASE WHEN impact_energy > 0 THEN oil_yield * 1000 / impact_energy ELSE 0 END as energy_efficiency_ratio
      FROM press_snapshots
      WHERE impact_energy > 0
      ORDER BY impact_energy ASC
      LIMIT ?
    `).all(Number(limit)) as Array<{
      id: number;
      impact_energy: number;
      oil_yield: number;
      effective_efficiency: number;
      water_flow: number;
      hammer_weight: number;
      energy_efficiency_ratio: number;
    }>;

    const avgEnergyEfficiency = energyData.length > 0
      ? energyData.reduce((sum, d) => sum + d.energy_efficiency_ratio, 0) / energyData.length
      : 0;

    res.json({
      success: true,
      data: {
        records: energyData,
        avgEnergyEfficiency,
        totalEnergy: energyData.reduce((sum, d) => sum + d.impact_energy, 0),
        totalOil: energyData.reduce((sum, d) => sum + d.oil_yield, 0),
      },
    });
  } catch (error) {
    console.error('Failed to get energy efficiency:', error);
    res.status(500).json({ success: false, error: 'Failed to get energy efficiency data' });
  }
});

export default router;
