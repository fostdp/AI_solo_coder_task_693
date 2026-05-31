import { useEffect } from 'react';
import { useOilPressStore } from '../store/useOilPressStore';
import type { Snapshot } from '../lib/api';

export default function SnapshotHistory() {
  const { snapshots, snapshotsTotal, isLoading, loadSnapshots, error } = useOilPressStore();

  useEffect(() => {
    loadSnapshots();
  }, [loadSnapshots]);

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getEfficiencyRating = (oilYield: number) => {
    if (oilYield >= 8) return { text: '极佳', color: 'text-green-600 bg-green-100' };
    if (oilYield >= 5) return { text: '良好', color: 'text-blue-600 bg-blue-100' };
    if (oilYield >= 3) return { text: '一般', color: 'text-yellow-600 bg-yellow-100' };
    return { text: '较低', color: 'text-red-600 bg-red-100' };
  };

  const getIntegrityColor = (integrity: number) => {
    if (integrity >= 0.8) return 'text-green-600';
    if (integrity >= 0.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-amber-50 border-4 border-amber-800 rounded-xl p-6 shadow-xl h-full">
      <h2 className="text-2xl font-bold text-amber-900 mb-4 text-center border-b-2 border-amber-300 pb-3">
        📜 历史快照
        <span className="text-sm font-normal text-amber-600 ml-2">({snapshotsTotal} 条记录)</span>
      </h2>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {isLoading && snapshots.length === 0 ? (
        <div className="text-center py-8 text-amber-700">
          <div className="animate-spin text-4xl mb-2">⏳</div>
          加载中...
        </div>
      ) : snapshots.length === 0 ? (
        <div className="text-center py-12 text-amber-600">
          <div className="text-5xl mb-4">📷</div>
          <p className="text-lg">暂无快照记录</p>
          <p className="text-sm mt-2">点击"保存快照"记录当前榨油状态</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
          {snapshots.map((snapshot: Snapshot, index: number) => {
            const rating = getEfficiencyRating(snapshot.oil_yield);
            return (
              <div
                key={snapshot.id}
                className={`bg-white rounded-lg p-4 border-2 transition-all shadow-sm hover:shadow-md ${
                  snapshot.is_overloaded ? 'border-red-400 bg-red-50' : 'border-amber-200 hover:border-amber-400'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-amber-600 text-white text-xs px-2 py-1 rounded font-bold">
                      #{index + 1}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded font-semibold ${rating.color}`}>
                      {rating.text}
                    </span>
                    {snapshot.is_overloaded && (
                      <span className="text-xs px-2 py-1 rounded font-semibold bg-red-200 text-red-700 animate-pulse">
                        ⚠️ 过载
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-amber-600">{formatDate(snapshot.timestamp)}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-sm mb-2">
                  <div className="bg-blue-50 rounded p-2 text-center">
                    <div className="text-blue-600 text-xs">水流</div>
                    <div className="font-bold text-blue-800">{snapshot.water_flow.toFixed(0)}%</div>
                  </div>
                  <div className="bg-gray-50 rounded p-2 text-center">
                    <div className="text-gray-600 text-xs">锤重</div>
                    <div className="font-bold text-gray-800">{snapshot.hammer_weight.toFixed(0)}kg</div>
                  </div>
                  <div className="bg-amber-50 rounded p-2 text-center">
                    <div className="text-amber-600 text-xs">转速</div>
                    <div className="font-bold text-amber-800">{snapshot.wheel_speed.toFixed(1)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-sm mb-2">
                  <div className="bg-red-50 rounded p-2 text-center">
                    <div className="text-red-600 text-xs">撞击力</div>
                    <div className="font-bold text-red-800">{(snapshot.impact_force / 1000).toFixed(1)}kN</div>
                  </div>
                  <div className="bg-purple-50 rounded p-2 text-center">
                    <div className="text-purple-600 text-xs">能量</div>
                    <div className="font-bold text-purple-800">{snapshot.impact_energy.toFixed(0)}J</div>
                  </div>
                  <div className="bg-yellow-50 rounded p-2 text-center">
                    <div className="text-yellow-600 text-xs">出油</div>
                    <div className="font-bold text-yellow-800">{snapshot.oil_yield.toFixed(2)}ml</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-sm mb-2">
                  <div className="bg-blue-50 rounded p-2 text-center">
                    <div className="text-blue-600 text-xs">回弹系数</div>
                    <div className="font-bold text-blue-800">{snapshot.rebound_coefficient.toFixed(2)}</div>
                  </div>
                  <div className="bg-green-50 rounded p-2 text-center">
                    <div className="text-green-600 text-xs">油饼完整</div>
                    <div className={`font-bold ${getIntegrityColor(snapshot.cake_integrity)}`}>
                      {(snapshot.cake_integrity * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="bg-orange-50 rounded p-2 text-center">
                    <div className="text-orange-600 text-xs">效率</div>
                    <div className="font-bold text-orange-800">{(snapshot.effective_efficiency * 100).toFixed(0)}%</div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-amber-100">
                  <span className="text-xs text-amber-600">
                    第 {snapshot.cycle_count} 次撞击
                  </span>
                  <span className="text-xs text-green-600 font-semibold">
                    累计: {snapshot.total_oil.toFixed(1)} ml
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        onClick={() => loadSnapshots()}
        disabled={isLoading}
        className="w-full mt-4 py-2 bg-amber-200 hover:bg-amber-300 text-amber-800 rounded-lg font-semibold transition-all disabled:opacity-50"
      >
        🔄 刷新记录
      </button>
    </div>
  );
}
