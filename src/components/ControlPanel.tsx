import { useOilPressStore } from '../store/useOilPressStore';
import { PHYSICAL_CONSTANTS } from '../lib/physics';

export default function ControlPanel() {
  const {
    waterFlow,
    hammerWeight,
    isRunning,
    simulationResult,
    totalOil,
    cycleCount,
    cakeIntegrity,
    totalEnergy,
    isLoading,
    setWaterFlow,
    setHammerWeight,
    toggleRunning,
    takeSnapshot,
    reset,
  } = useOilPressStore();

  const getIntegrityColor = (integrity: number) => {
    if (integrity >= 0.8) return 'text-green-600';
    if (integrity >= 0.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getIntegrityStatus = (integrity: number) => {
    if (integrity >= 0.8) return '完好';
    if (integrity >= 0.5) return '轻度损伤';
    return '严重损伤';
  };

  const getEfficiencyColor = (eff: number) => {
    if (eff >= 0.7) return 'text-green-600';
    if (eff >= 0.4) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-amber-50 border-4 border-amber-800 rounded-xl p-6 shadow-xl">
      <h2 className="text-2xl font-bold text-amber-900 mb-6 text-center border-b-2 border-amber-300 pb-3">
        ⚙️ 控制面板
      </h2>

      <div className="space-y-6">
        <div className="bg-amber-100 rounded-lg p-4">
          <label className="block text-amber-900 font-semibold mb-2">
            💧 水流速度: <span className="text-blue-600 text-xl">{waterFlow.toFixed(0)}</span> %
          </label>
          <input
            type="range"
            min={PHYSICAL_CONSTANTS.MIN_FLOW}
            max={PHYSICAL_CONSTANTS.MAX_FLOW}
            value={waterFlow}
            onChange={(e) => setWaterFlow(Number(e.target.value))}
            className="w-full h-3 bg-blue-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            disabled={isLoading}
          />
          <div className="flex justify-between text-sm text-amber-700 mt-1">
            <span>微弱</span>
            <span>湍急</span>
          </div>
        </div>

        <div className="bg-amber-100 rounded-lg p-4">
          <label className="block text-amber-900 font-semibold mb-2">
            🏋️ 撞锤重量: <span className="text-gray-700 text-xl">{hammerWeight.toFixed(0)}</span> kg
          </label>
          <input
            type="range"
            min={PHYSICAL_CONSTANTS.MIN_WEIGHT}
            max={PHYSICAL_CONSTANTS.MAX_WEIGHT}
            value={hammerWeight}
            onChange={(e) => setHammerWeight(Number(e.target.value))}
            className="w-full h-3 bg-gray-300 rounded-lg appearance-none cursor-pointer accent-gray-600"
            disabled={isLoading}
          />
          <div className="flex justify-between text-sm text-amber-700 mt-1">
            <span>轻 (10kg)</span>
            <span>重 (200kg)</span>
          </div>
        </div>

        {simulationResult?.isOverloaded && (
          <div className="bg-red-100 border-2 border-red-500 rounded-lg p-3 animate-pulse">
            <div className="flex items-center gap-2 text-red-700 font-bold">
              <span className="text-xl">⚠️</span>
              <span>警告：撞击力过大，油饼已破碎！</span>
            </div>
            <p className="text-sm text-red-600 mt-1">
              建议降低撞锤重量或水流速度，出油效率已下降。
            </p>
          </div>
        )}

        <div className="bg-gradient-to-r from-amber-200 to-orange-200 rounded-lg p-4">
          <h3 className="text-lg font-bold text-amber-900 mb-3">📊 实时数据</h3>
          {simulationResult && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-white/60 rounded p-2">
                  <div className="text-amber-700">水轮转速</div>
                  <div className="text-xl font-bold text-amber-900">{simulationResult.wheelSpeed.toFixed(1)} RPM</div>
                </div>
                <div className="bg-white/60 rounded p-2">
                  <div className="text-amber-700">撞击力</div>
                  <div className="text-xl font-bold text-red-600">{(simulationResult.impactForce / 1000).toFixed(2)} kN</div>
                </div>
                <div className="bg-white/60 rounded p-2">
                  <div className="text-amber-700">撞击能量</div>
                  <div className="text-xl font-bold text-purple-600">{simulationResult.impactEnergy.toFixed(1)} J</div>
                </div>
                <div className="bg-white/60 rounded p-2">
                  <div className="text-amber-700">单次出油</div>
                  <div className="text-xl font-bold text-yellow-600">{simulationResult.oilYield.toFixed(2)} ml</div>
                </div>
                <div className="bg-white/60 rounded p-2">
                  <div className="text-amber-700">周期时长</div>
                  <div className="text-xl font-bold text-amber-900">{(simulationResult.cycleDuration / 1000).toFixed(2)} s</div>
                </div>
                <div className="bg-white/60 rounded p-2">
                  <div className="text-amber-700">综合效率</div>
                  <div className={`text-xl font-bold ${getEfficiencyColor(simulationResult.effectiveEfficiency)}`}>
                    {(simulationResult.effectiveEfficiency * 100).toFixed(0)}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm bg-white/40 rounded p-2">
                <div>
                  <div className="text-amber-700">回弹系数</div>
                  <div className="font-bold text-blue-600">{simulationResult.reboundCoefficient.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-amber-700">最佳频率</div>
                  <div className="font-bold text-green-600">{simulationResult.optimalFrequency.toFixed(2)} Hz</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-gradient-to-r from-yellow-200 to-amber-200 rounded-lg p-4">
          <h3 className="text-lg font-bold text-amber-900 mb-3">🏺 累计统计</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-700">{totalOil.toFixed(1)}</div>
              <div className="text-sm text-amber-700">总出油量 (ml)</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-amber-800">{cycleCount}</div>
              <div className="text-sm text-amber-700">撞击次数</div>
            </div>
            <div className="text-center">
              <div className={`text-3xl font-bold ${getIntegrityColor(cakeIntegrity)}`}>
                {(cakeIntegrity * 100).toFixed(0)}%
              </div>
              <div className="text-sm text-amber-700">油饼完整性</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-700">{totalEnergy.toFixed(0)}</div>
              <div className="text-sm text-amber-700">总能量 (J)</div>
            </div>
          </div>
          <div className="mt-3 text-center">
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
              cakeIntegrity >= 0.8 ? 'bg-green-200 text-green-800' :
              cakeIntegrity >= 0.5 ? 'bg-yellow-200 text-yellow-800' :
              'bg-red-200 text-red-800'
            }`}>
              {getIntegrityStatus(cakeIntegrity)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={toggleRunning}
            disabled={isLoading}
            className={`w-full py-4 rounded-lg font-bold text-xl text-white transition-all transform hover:scale-105 active:scale-95 shadow-lg ${
              isRunning
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-green-600 hover:bg-green-700'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isRunning ? '⏸️ 停止运转' : '▶️ 开始运转'}
          </button>

          <div className="flex gap-3">
            <button
              onClick={takeSnapshot}
              disabled={isLoading}
              className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              📷 保存快照
            </button>
            <button
              onClick={reset}
              disabled={isLoading}
              className="flex-1 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🔄 重置
            </button>
          </div>
        </div>

        <div className="bg-amber-100 rounded-lg p-4 text-sm text-amber-800">
          <h4 className="font-semibold mb-2">📖 操作说明</h4>
          <ul className="list-disc list-inside space-y-1">
            <li>调节水流速度影响水轮转速</li>
            <li>增加撞锤重量提升撞击力</li>
            <li>撞击力过大会导致油饼破碎</li>
            <li>频率过高会降低出油效率（回弹效应）</li>
            <li>随时可保存当前状态快照</li>
          </ul>
        </div>

        <div className="bg-blue-50 rounded-lg p-4 text-sm text-blue-800 border border-blue-200">
          <h4 className="font-semibold mb-2">🔬 物理模型说明</h4>
          <div className="space-y-1 text-xs">
            <p><strong>油料回弹：</strong>频率 {'>'} {PHYSICAL_CONSTANTS.OPTIMAL_IMPACT_INTERVAL}Hz 时效率下降</p>
            <p><strong>屈服强度：</strong>{(PHYSICAL_CONSTANTS.CAKE_YIELD_STRENGTH / 1000).toFixed(0)} kN 内效率最优</p>
            <p><strong>破碎阈值：</strong>{(PHYSICAL_CONSTANTS.CAKE_BREAKING_THRESHOLD / 1000).toFixed(0)} kN 以上油饼破碎</p>
          </div>
        </div>
      </div>
    </div>
  );
}
