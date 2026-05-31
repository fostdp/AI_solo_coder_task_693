import { useEffect, useRef, useState } from 'react';
import { getOilTrend, getFrequencyAnalysis, type OilTrendRecord, type FrequencyDataPoint } from '../lib/api';

type ChartType = 'oil-trend' | 'frequency-efficiency' | 'energy-yield';

export default function OilYieldChart() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [chartType, setChartType] = useState<ChartType>('oil-trend');
  const [oilTrendData, setOilTrendData] = useState<OilTrendRecord[]>([]);
  const [frequencyData, setFrequencyData] = useState<FrequencyDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [chartType]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (chartType === 'oil-trend' || chartType === 'energy-yield') {
        const trend = await getOilTrend(50);
        setOilTrendData(trend.records);
      }
      if (chartType === 'frequency-efficiency') {
        const freq = await getFrequencyAnalysis();
        setFrequencyData(freq.frequencyData);
      }
    } catch (error) {
      console.error('Failed to load chart data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isLoading) return;
    drawChart();
  }, [chartType, oilTrendData, frequencyData, isLoading]);

  const drawChart = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = { top: 30, right: 20, bottom: 50, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = '#FFFBF0';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#E8D5B7';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
    }

    for (let i = 0; i <= 5; i++) {
      const x = padding.left + (chartWidth / 5) * i;
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, height - padding.bottom);
      ctx.stroke();
    }

    ctx.strokeStyle = '#5D3A1A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.lineTo(width - padding.right, height - padding.bottom);
    ctx.stroke();

    if (chartType === 'oil-trend') {
      drawOilTrendChart(ctx, padding, chartWidth, chartHeight, width, height);
    } else if (chartType === 'frequency-efficiency') {
      drawFrequencyChart(ctx, padding, chartWidth, chartHeight, width, height);
    } else if (chartType === 'energy-yield') {
      drawEnergyYieldChart(ctx, padding, chartWidth, chartHeight, width, height);
    }
  };

  const drawOilTrendChart = (
    ctx: CanvasRenderingContext2D,
    padding: { top: number; right: number; bottom: number; left: number },
    chartWidth: number,
    chartHeight: number,
    width: number,
    height: number
  ) => {
    if (oilTrendData.length === 0) {
      ctx.fillStyle = '#8B4513';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无数据，请先保存快照', padding.left + chartWidth / 2, padding.top + chartHeight / 2);
      return;
    }

    const maxTotalOil = Math.max(...oilTrendData.map(d => d.total_oil)) * 1.1 || 1;
    const maxYield = Math.max(...oilTrendData.map(d => d.oil_yield)) * 1.1 || 1;

    ctx.fillStyle = '#5D3A1A';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (chartHeight / 5) * i;
      const value = maxTotalOil - (maxTotalOil / 5) * i;
      ctx.fillText(value.toFixed(1), padding.left - 10, y + 4);
    }

    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(oilTrendData.length / 5));
    for (let i = 0; i < oilTrendData.length; i += step) {
      const x = padding.left + (chartWidth / (oilTrendData.length - 1)) * i;
      ctx.fillText(`#${oilTrendData[i].id}`, x, height - padding.bottom + 20);
    }

    ctx.fillStyle = '#8B4513';
    ctx.font = 'bold 12px sans-serif';
    ctx.save();
    ctx.translate(15, padding.top + chartHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('累计出油量 (kg)', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#8B4513';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('快照序号', padding.left + chartWidth / 2, height - 10);

    const totalOilGradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    totalOilGradient.addColorStop(0, 'rgba(218, 165, 32, 0.3)');
    totalOilGradient.addColorStop(1, 'rgba(218, 165, 32, 0.1)');

    ctx.beginPath();
    ctx.moveTo(padding.left, height - padding.bottom);
    oilTrendData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (oilTrendData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.total_oil / maxTotalOil);
      ctx.lineTo(x, y);
    });
    ctx.lineTo(padding.left + chartWidth, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = totalOilGradient;
    ctx.fill();

    ctx.beginPath();
    oilTrendData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (oilTrendData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.total_oil / maxTotalOil);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.strokeStyle = '#DAA520';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    oilTrendData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (oilTrendData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - (d.oil_yield / maxYield) * 0.5);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.strokeStyle = '#CD853F';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    oilTrendData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (oilTrendData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.total_oil / maxTotalOil);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = d.is_overloaded ? '#FF0000' : '#DAA520';
      ctx.fill();
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    ctx.fillStyle = '#DAA520';
    ctx.fillRect(width - padding.right - 120, padding.top + 10, 12, 12);
    ctx.fillStyle = '#5D3A1A';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('累计出油', width - padding.right - 100, padding.top + 20);

    ctx.fillStyle = '#CD853F';
    ctx.fillRect(width - padding.right - 120, padding.top + 30, 12, 12);
    ctx.fillStyle = '#5D3A1A';
    ctx.fillText('单次出油', width - padding.right - 100, padding.top + 40);
  };

  const drawFrequencyChart = (
    ctx: CanvasRenderingContext2D,
    padding: { top: number; right: number; bottom: number; left: number },
    chartWidth: number,
    chartHeight: number,
    width: number,
    height: number
  ) => {
    if (frequencyData.length === 0) {
      ctx.fillStyle = '#8B4513';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无数据，请先保存不同水流速度的快照', padding.left + chartWidth / 2, padding.top + chartHeight / 2);
      return;
    }

    const maxFrequency = Math.max(...frequencyData.map(d => d.avg_frequency)) * 1.1 || 1;
    const maxEfficiency = 1.0;

    ctx.fillStyle = '#5D3A1A';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (chartHeight / 5) * i;
      const value = maxEfficiency - (maxEfficiency / 5) * i;
      ctx.fillText((value * 100).toFixed(0) + '%', padding.left - 10, y + 4);
    }

    ctx.textAlign = 'center';
    frequencyData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (frequencyData.length - 1)) * i;
      ctx.fillText(d.avg_frequency.toFixed(2) + 'Hz', x, height - padding.bottom + 20);
    });

    ctx.fillStyle = '#8B4513';
    ctx.font = 'bold 12px sans-serif';
    ctx.save();
    ctx.translate(15, padding.top + chartHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('综合效率 (%)', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#8B4513';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('撞击频率 (Hz)', padding.left + chartWidth / 2, height - 10);

    const efficiencyGradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    efficiencyGradient.addColorStop(0, 'rgba(34, 139, 34, 0.3)');
    efficiencyGradient.addColorStop(1, 'rgba(34, 139, 34, 0.1)');

    ctx.beginPath();
    ctx.moveTo(padding.left, height - padding.bottom);
    frequencyData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (frequencyData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.avg_efficiency / maxEfficiency);
      ctx.lineTo(x, y);
    });
    ctx.lineTo(padding.left + chartWidth, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = efficiencyGradient;
    ctx.fill();

    ctx.beginPath();
    frequencyData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (frequencyData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.avg_efficiency / maxEfficiency);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.strokeStyle = '#228B22';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    frequencyData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (frequencyData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.avg_rebound / 1.0);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.strokeStyle = '#4169E1';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    frequencyData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (frequencyData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.avg_efficiency / maxEfficiency);
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#228B22';
      ctx.fill();
      ctx.strokeStyle = '#006400';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    ctx.fillStyle = '#228B22';
    ctx.fillRect(width - padding.right - 120, padding.top + 10, 12, 12);
    ctx.fillStyle = '#5D3A1A';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('综合效率', width - padding.right - 100, padding.top + 20);

    ctx.fillStyle = '#4169E1';
    ctx.fillRect(width - padding.right - 120, padding.top + 30, 12, 12);
    ctx.fillStyle = '#5D3A1A';
    ctx.fillText('回弹系数', width - padding.right - 100, padding.top + 40);
  };

  const drawEnergyYieldChart = (
    ctx: CanvasRenderingContext2D,
    padding: { top: number; right: number; bottom: number; left: number },
    chartWidth: number,
    chartHeight: number,
    width: number,
    height: number
  ) => {
    if (oilTrendData.length === 0) {
      ctx.fillStyle = '#8B4513';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无数据，请先保存快照', padding.left + chartWidth / 2, padding.top + chartHeight / 2);
      return;
    }

    const maxEnergy = Math.max(...oilTrendData.map(d => d.impact_energy)) * 1.1 || 1;
    const maxYield = Math.max(...oilTrendData.map(d => d.oil_yield)) * 1.1 || 1;

    ctx.fillStyle = '#5D3A1A';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (chartHeight / 5) * i;
      const value = maxYield - (maxYield / 5) * i;
      ctx.fillText(value.toFixed(2), padding.left - 10, y + 4);
    }

    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(oilTrendData.length / 5));
    for (let i = 0; i < oilTrendData.length; i += step) {
      const x = padding.left + (chartWidth / (oilTrendData.length - 1)) * i;
      ctx.fillText((oilTrendData[i].impact_energy / 1000).toFixed(1) + 'k', x, height - padding.bottom + 20);
    }

    ctx.fillStyle = '#8B4513';
    ctx.font = 'bold 12px sans-serif';
    ctx.save();
    ctx.translate(15, padding.top + chartHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('出油量 (kg)', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#8B4513';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('撞击能量 (kJ)', padding.left + chartWidth / 2, height - 10);

    oilTrendData.forEach((d, i) => {
      const x = padding.left + (chartWidth / (oilTrendData.length - 1)) * i;
      const y = padding.top + chartHeight * (1 - d.oil_yield / maxYield);
      const radius = 3 + d.effective_efficiency * 5;
      
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      
      const bubbleGradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
      if (d.is_overloaded) {
        bubbleGradient.addColorStop(0, 'rgba(255, 99, 71, 0.8)');
        bubbleGradient.addColorStop(1, 'rgba(255, 0, 0, 0.5)');
      } else {
        bubbleGradient.addColorStop(0, 'rgba(255, 215, 0, 0.8)');
        bubbleGradient.addColorStop(1, 'rgba(218, 165, 32, 0.5)');
      }
      ctx.fillStyle = bubbleGradient;
      ctx.fill();
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    ctx.fillStyle = '#DAA520';
    ctx.beginPath();
    ctx.arc(width - padding.right - 114, padding.top + 16, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5D3A1A';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('正常快照', width - padding.right - 100, padding.top + 20);

    ctx.fillStyle = '#FF6347';
    ctx.beginPath();
    ctx.arc(width - padding.right - 114, padding.top + 36, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5D3A1A';
    ctx.fillText('过载快照', width - padding.right - 100, padding.top + 40);
  };

  return (
    <div className="bg-amber-50 border-4 border-amber-800 rounded-xl p-6 shadow-xl">
      <h2 className="text-2xl font-bold text-amber-900 mb-6 text-center border-b-2 border-amber-300 pb-3">
        📈 出油曲线分析
      </h2>

      <div className="flex gap-2 mb-4">
        {[
          { type: 'oil-trend' as ChartType, label: '📊 出油趋势', desc: '累计出油量' },
          { type: 'frequency-efficiency' as ChartType, label: '⚡ 频率-效率', desc: '频率与效率关系' },
          { type: 'energy-yield' as ChartType, label: '💪 能量-出油', desc: '能量与出油量关系' },
        ].map(tab => (
          <button
            key={tab.type}
            onClick={() => setChartType(tab.type)}
            className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${
              chartType === tab.type
                ? 'bg-amber-600 text-white shadow-lg scale-105'
                : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
            }`}
          >
            <div className="text-lg">{tab.label}</div>
            <div className="text-xs opacity-80">{tab.desc}</div>
          </button>
        ))}
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={700}
          height={350}
          className="w-full border-2 border-amber-600 rounded-lg bg-amber-50"
        />
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-amber-50/80 rounded-lg">
            <div className="text-amber-800 font-semibold animate-pulse">加载数据中...</div>
          </div>
        )}
      </div>

      <button
        onClick={loadData}
        className="mt-4 w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
      >
        🔄 刷新数据
      </button>
    </div>
  );
}
