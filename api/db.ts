import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'data', 'oilpress.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function migrateDatabase() {
  const pragma = db.prepare("PRAGMA table_info(press_snapshots)");
  const columns = pragma.all() as { name: string }[];
  const columnNames = columns.map(c => c.name);

  const newColumns = [
    { name: 'impact_energy', type: 'REAL', default: '0' },
    { name: 'rebound_coefficient', type: 'REAL', default: '0.85' },
    { name: 'cake_integrity', type: 'REAL', default: '1.0' },
    { name: 'effective_efficiency', type: 'REAL', default: '1.0' },
    { name: 'optimal_frequency', type: 'REAL', default: '1.25' },
    { name: 'is_overloaded', type: 'INTEGER', default: '0' },
  ];

  newColumns.forEach(col => {
    if (!columnNames.includes(col.name)) {
      db.exec(`ALTER TABLE press_snapshots ADD COLUMN ${col.name} ${col.type} DEFAULT ${col.default}`);
      console.log(`Added column ${col.name} to press_snapshots`);
    }
  });

  const statePragma = db.prepare("PRAGMA table_info(simulation_state)");
  const stateColumns = statePragma.all() as { name: string }[];
  const stateColumnNames = stateColumns.map(c => c.name);

  if (!stateColumnNames.includes('cake_integrity')) {
    db.exec('ALTER TABLE simulation_state ADD COLUMN cake_integrity REAL NOT NULL DEFAULT 1.0');
    console.log('Added column cake_integrity to simulation_state');
  }
  if (!stateColumnNames.includes('total_energy')) {
    db.exec('ALTER TABLE simulation_state ADD COLUMN total_energy REAL NOT NULL DEFAULT 0');
    console.log('Added column total_energy to simulation_state');
  }
}

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS hydraulic_params (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      water_flow REAL NOT NULL,
      hammer_weight REAL NOT NULL,
      water_wheel_radius REAL NOT NULL,
      hammer_drop_height REAL NOT NULL,
      impact_force REAL,
      impact_energy REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS press_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      water_flow REAL NOT NULL,
      hammer_weight REAL NOT NULL,
      wheel_speed REAL NOT NULL,
      impact_force REAL NOT NULL,
      impact_energy REAL NOT NULL DEFAULT 0,
      oil_yield REAL NOT NULL,
      total_oil REAL NOT NULL,
      cycle_count INTEGER NOT NULL,
      rebound_coefficient REAL NOT NULL DEFAULT 0.85,
      cake_integrity REAL NOT NULL DEFAULT 1.0,
      effective_efficiency REAL NOT NULL DEFAULT 1.0,
      optimal_frequency REAL NOT NULL DEFAULT 1.25,
      is_overloaded INTEGER NOT NULL DEFAULT 0,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS simulation_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      water_flow REAL NOT NULL DEFAULT 50,
      hammer_weight REAL NOT NULL DEFAULT 50,
      total_oil REAL NOT NULL DEFAULT 0,
      cycle_count INTEGER NOT NULL DEFAULT 0,
      cake_integrity REAL NOT NULL DEFAULT 1.0,
      total_energy REAL NOT NULL DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  migrateDatabase();

  const stateExists = db.prepare('SELECT COUNT(*) as count FROM simulation_state').get() as { count: number };
  if (stateExists.count === 0) {
    db.prepare('INSERT INTO simulation_state (id, water_flow, hammer_weight, total_oil, cycle_count) VALUES (1, 50, 50, 0, 0)').run();
  }

  console.log('Database initialized successfully');
}

initDatabase();

export default db;
