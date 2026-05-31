import { useEffect } from 'react';
import OilPressCanvas from '../components/OilPressCanvas';
import ControlPanel from '../components/ControlPanel';
import SnapshotHistory from '../components/SnapshotHistory';
import OilYieldChart from '../components/OilYieldChart';
import { useOilPressStore } from '../store/useOilPressStore';

export default function Home() {
  const { loadState, loadSnapshots, error } = useOilPressStore();

  useEffect(() => {
    loadState();
    loadSnapshots();
  }, [loadState, loadSnapshots]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-100 via-amber-50 to-orange-100">
      <header className="bg-gradient-to-r from-amber-800 via-amber-700 to-orange-800 text-white py-6 shadow-lg">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-2 flex items-center justify-center gap-3">
              <span className="text-5xl">⚙️</span>
              古代水力榨油机模拟
              <span className="text-5xl">🏺</span>
            </h1>
            <p className="text-amber-200 text-lg">
              体验中国古代智慧 · 水流驱动 · 重力撞击 · 物理仿真
            </p>
          </div>
        </div>
      </header>

      {error && (
        <div className="container mx-auto px-4 mt-4">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
            <span>⚠️ {error}</span>
            <button
              onClick={() => window.location.reload()}
              className="text-red-700 underline hover:text-red-900"
            >
              刷新页面
            </button>
          </div>
        </div>
      )}

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3">
            <ControlPanel />
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white/80 rounded-xl p-6 border-4 border-amber-800 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-amber-900">🎨 模拟演示</h2>
                <div className="flex items-center gap-2 text-sm text-amber-700">
                  <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
                  实时动画
                </div>
              </div>
              <OilPressCanvas />
              
              <div className="mt-6 grid grid-cols-4 gap-4">
                <div className="bg-blue-50 rounded-lg p-3 text-center border-2 border-blue-200">
                  <div className="text-3xl mb-1">💧</div>
                  <div className="text-xs text-blue-600 font-semibold">水轮传动</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center border-2 border-gray-200">
                  <div className="text-3xl mb-1">🏋️</div>
                  <div className="text-xs text-gray-600 font-semibold">重力撞击</div>
                </div>
                <div className="bg-yellow-50 rounded-lg p-3 text-center border-2 border-yellow-200">
                  <div className="text-3xl mb-1">🫒</div>
                  <div className="text-xs text-yellow-600 font-semibold">物理榨油</div>
                </div>
                <div className="bg-amber-50 rounded-lg p-3 text-center border-2 border-amber-200">
                  <div className="text-3xl mb-1">📊</div>
                  <div className="text-xs text-amber-600 font-semibold">数据记录</div>
                </div>
              </div>
            </div>

            <div className="mt-6 bg-gradient-to-r from-amber-100 to-orange-100 rounded-xl p-6 border-2 border-amber-300">
              <h3 className="text-xl font-bold text-amber-900 mb-3">📚 古代榨油工艺说明</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-amber-800">
                <div className="bg-white/70 rounded-lg p-4">
                  <h4 className="font-bold text-amber-900 mb-2">🌊 水力驱动</h4>
                  <p>利用自然水流冲击水轮产生旋转动力，通过传动机构带动撞锤起落，是古代利用清洁能源的典范。</p>
                </div>
                <div className="bg-white/70 rounded-lg p-4">
                  <h4 className="font-bold text-amber-900 mb-2">💥 撞击榨油</h4>
                  <p>沉重的撞锤反复撞击装有油料的榨槽，利用巨大的冲击力将油料中的油脂挤压出来。</p>
                </div>
                <div className="bg-white/70 rounded-lg p-4">
                  <h4 className="font-bold text-amber-900 mb-2">🏺 油脂收集</h4>
                  <p>被挤压出的油脂通过导流槽汇集到收集容器中，经过滤后即可得到纯净的植物油。</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <SnapshotHistory />
          </div>
        </div>

        <div className="mt-8">
          <OilYieldChart />
        </div>

        <div className="mt-8 bg-white/60 rounded-xl p-6 border-2 border-amber-300">
          <h3 className="text-xl font-bold text-amber-900 mb-4">🔬 物理模型说明</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <h4 className="font-bold text-blue-800 mb-2">水轮转速计算</h4>
              <p className="text-blue-700">
                ω = √(2απ) × (Q/Qmax)
                <br />
                <span className="text-xs">基于水流流量和转动惯量计算</span>
              </p>
            </div>
            <div className="bg-red-50 rounded-lg p-4 border border-red-200">
              <h4 className="font-bold text-red-800 mb-2">撞击力计算</h4>
              <p className="text-red-700">
                F = m × (v_gravity + v_wheel) / Δt
                <br />
                <span className="text-xs">动量定理，考虑重力和水轮贡献</span>
              </p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
              <h4 className="font-bold text-purple-800 mb-2">撞击能量计算</h4>
              <p className="text-purple-700">
                E = ½ × m × v²
                <br />
                <span className="text-xs">动能公式，用于效率评估</span>
              </p>
            </div>
            <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
              <h4 className="font-bold text-yellow-800 mb-2">出油率计算</h4>
              <p className="text-yellow-700">
                Y = k × F_norm × W_norm × η_total
                <br />
                <span className="text-xs">η = η_force × η_rebound × η_cake</span>
              </p>
            </div>
            <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-200">
              <h4 className="font-bold text-cyan-800 mb-2">油料回弹模型</h4>
              <p className="text-cyan-700">
                η_rebound = f(cycle_duration)
                <br />
                <span className="text-xs">频率过高导致油料来不及回弹</span>
              </p>
            </div>
            <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
              <h4 className="font-bold text-orange-800 mb-2">油饼强度极限</h4>
              <p className="text-orange-700">
                F ≤ F_yield: η ↑
                <br />
                F {'>>'} F_break: η ↓ (破碎)
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <h4 className="font-bold text-green-800 mb-2">周期时长</h4>
              <p className="text-green-700">
                T = 2000 + (100 - Q) × 30 ms
                <br />
                <span className="text-xs">水流越快，周期越短</span>
              </p>
            </div>
            <div className="bg-pink-50 rounded-lg p-4 border border-pink-200">
              <h4 className="font-bold text-pink-800 mb-2">最优频率</h4>
              <p className="text-pink-700">
                f_optimal ≈ 1.25 Hz
                <br />
                <span className="text-xs">兼顾回弹和效率的平衡点</span>
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-gradient-to-r from-amber-800 via-amber-700 to-orange-800 text-amber-200 py-6 mt-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm">
            🏺 古代水力榨油机模拟器 · 传承千年匠心智慧 · 弘扬中华科技文明
          </p>
          <p className="text-xs mt-2 text-amber-400">
            全栈技术栈: React + TypeScript + Express + SQLite + Canvas
          </p>
        </div>
      </footer>
    </div>
  );
}
