import { useEffect, useRef } from 'react';
import { useOilPressStore } from '../store/useOilPressStore';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  type: 'dust' | 'oil' | 'splash';
}

export default function OilPressCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);

  const {
    waterFlow,
    hammerWeight,
    isRunning,
    wheelAngle,
    hammerPosition,
    isImpacting,
    oilDrops,
    vibration,
    simulationResult,
    cakeIntegrity,
    updateSimulation,
  } = useOilPressStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const addParticles = (x: number, y: number, count: number, type: Particle['type']) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = type === 'oil' ? 2 + Math.random() * 3 : 1 + Math.random() * 2;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (type === 'splash' ? 3 : 2),
          life: 1,
          maxLife: type === 'oil' ? 60 : 40,
          size: type === 'oil' ? 3 + Math.random() * 4 : 2 + Math.random() * 3,
          color: type === 'oil' 
            ? `rgba(218, 165, 32, ${0.6 + Math.random() * 0.4})`
            : type === 'splash'
            ? `rgba(135, 206, 250, ${0.5 + Math.random() * 0.3})`
            : `rgba(139, 69, 19, ${0.4 + Math.random() * 0.3})`,
          type,
        });
      }
    };

    const updateParticles = () => {
      particlesRef.current = particlesRef.current.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.15;
        p.life -= 1 / p.maxLife;
        return p.life > 0;
      });
    };

    const drawParticles = () => {
      ctx.save();
      particlesRef.current.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        if (p.type === 'oil') {
          ctx.ellipse(p.x, p.y, p.size, p.size * 1.3, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        }
        ctx.fillStyle = p.color;
        ctx.fill();
      });
      ctx.restore();
    };

    const drawWaterWheel = (cx: number, cy: number, radius: number, angle: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      const wheelGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      wheelGradient.addColorStop(0, '#A0522D');
      wheelGradient.addColorStop(0.5, '#8B4513');
      wheelGradient.addColorStop(1, '#5D3A1A');
      
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = wheelGradient;
      ctx.fill();
      ctx.strokeStyle = '#3D2A1A';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.15, 0, Math.PI * 2);
      const hubGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.15);
      hubGradient.addColorStop(0, '#6B4423');
      hubGradient.addColorStop(1, '#3D2A1A');
      ctx.fillStyle = hubGradient;
      ctx.fill();

      const bucketCount = 12;
      for (let i = 0; i < bucketCount; i++) {
        const bucketAngle = (i / bucketCount) * Math.PI * 2;
        const bx = Math.cos(bucketAngle) * radius * 0.8;
        const by = Math.sin(bucketAngle) * radius * 0.8;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(bucketAngle + Math.PI / 2);

        const bucketGradient = ctx.createLinearGradient(-15, -20, 15, 15);
        bucketGradient.addColorStop(0, '#CD853F');
        bucketGradient.addColorStop(1, '#8B4513');

        ctx.beginPath();
        ctx.moveTo(-15, -20);
        ctx.lineTo(15, -20);
        ctx.lineTo(10, 15);
        ctx.lineTo(-10, 15);
        ctx.closePath();
        ctx.fillStyle = bucketGradient;
        ctx.fill();
        ctx.strokeStyle = '#3D2A1A';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-12, -18);
        ctx.lineTo(12, -18);
        ctx.strokeStyle = '#5D3A1A';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
      }

      for (let i = 0; i < 8; i++) {
        const spokeAngle = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(spokeAngle) * radius * 0.9, Math.sin(spokeAngle) * radius * 0.9);
        ctx.strokeStyle = '#3D2A1A';
        ctx.lineWidth = 6;
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(spokeAngle) * radius * 0.85, Math.sin(spokeAngle) * radius * 0.85);
        ctx.strokeStyle = '#6B4423';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawWaterFlow = (cx: number, cy: number, radius: number, flow: number) => {
      const normalizedFlow = flow / 100;
      
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(50, cy - radius - 50);
      ctx.quadraticCurveTo(cx - radius * 0.5, cy - radius - 30, cx - radius, cy - radius * 0.3);
      ctx.lineTo(cx - radius, cy + radius * 0.3);
      ctx.quadraticCurveTo(cx - radius * 0.5, cy + radius + 30, 50, cy + radius + 50);
      ctx.lineTo(20, cy + radius + 50);
      ctx.quadraticCurveTo(cx - radius * 0.7, cy + radius, cx - radius * 0.7, cy);
      ctx.quadraticCurveTo(cx - radius * 0.7, cy - radius, 20, cy - radius - 50);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(20, 0, cx - radius, 0);
      gradient.addColorStop(0, `rgba(64, 164, 223, ${0.3 + normalizedFlow * 0.4})`);
      gradient.addColorStop(1, `rgba(30, 144, 255, ${0.5 + normalizedFlow * 0.3})`);
      ctx.fillStyle = gradient;
      ctx.fill();

      const time = Date.now() / 200;
      for (let i = 0; i < 15 * normalizedFlow; i++) {
        const wx = 40 + (cx - radius - 60) * (((i * 0.13 + time) % 1));
        const wy = cy - radius + Math.sin(time * 2 + i) * 30 + (i % 3) * 20;
        ctx.beginPath();
        ctx.arc(wx, wy, 2 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.random() * 0.4})`;
        ctx.fill();
      }

      if (normalizedFlow > 0.6) {
        addParticles(cx - radius * 0.5, cy, Math.floor(normalizedFlow * 2), 'splash');
      }

      ctx.restore();
    };

    const drawHammer = (x: number, baseY: number, position: number, weight: number) => {
      const maxHeight = 120;
      const yOffset = position * maxHeight;
      const hammerY = baseY - yOffset;
      const headSize = 30 + weight * 0.15;

      ctx.save();

      const handleGradient = ctx.createLinearGradient(x - 8, hammerY - headSize - 80, x + 8, hammerY - headSize);
      handleGradient.addColorStop(0, '#8B4513');
      handleGradient.addColorStop(1, '#A0522D');
      
      ctx.beginPath();
      ctx.rect(x - 8, hammerY - headSize - 80, 16, 80);
      ctx.fillStyle = handleGradient;
      ctx.fill();
      ctx.strokeStyle = '#3D2A1A';
      ctx.lineWidth = 2;
      ctx.stroke();

      const headGradient = ctx.createLinearGradient(x - headSize, hammerY - headSize, x + headSize, hammerY + headSize * 0.5);
      headGradient.addColorStop(0, '#6A6A6A');
      headGradient.addColorStop(0.5, '#4A4A4A');
      headGradient.addColorStop(1, '#2A2A2A');

      ctx.beginPath();
      ctx.rect(x - headSize, hammerY - headSize, headSize * 2, headSize * 1.5);
      ctx.fillStyle = headGradient;
      ctx.fill();
      ctx.strokeStyle = '#1A1A1A';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - headSize, hammerY - headSize);
      ctx.lineTo(x - headSize + 10, hammerY - headSize + 10);
      ctx.lineTo(x + headSize - 10, hammerY - headSize + 10);
      ctx.lineTo(x + headSize, hammerY - headSize);
      ctx.strokeStyle = '#6A6A6A';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x - headSize * 0.6, hammerY - headSize * 0.2, 5, 0, Math.PI * 2);
      ctx.arc(x + headSize * 0.6, hammerY - headSize * 0.2, 5, 0, Math.PI * 2);
      const boltGradient = ctx.createRadialGradient(
        x - headSize * 0.6 - 2, hammerY - headSize * 0.2 - 2, 0,
        x - headSize * 0.6, hammerY - headSize * 0.2, 5
      );
      boltGradient.addColorStop(0, '#9A9A9A');
      boltGradient.addColorStop(1, '#5A5A5A');
      ctx.fillStyle = boltGradient;
      ctx.fill();

      ctx.restore();
    };

    const drawPressMechanism = (x: number, y: number, isImpacting: boolean, integrity: number, isOverloaded: boolean) => {
      ctx.save();

      const frameGradient = ctx.createLinearGradient(x - 60, y, x + 60, y + 20);
      frameGradient.addColorStop(0, '#6B4423');
      frameGradient.addColorStop(1, '#8B4513');
      
      ctx.beginPath();
      ctx.rect(x - 60, y, 120, 20);
      ctx.fillStyle = frameGradient;
      ctx.fill();
      ctx.strokeStyle = '#3D2A1A';
      ctx.lineWidth = 2;
      ctx.stroke();

      const pressDepth = isImpacting ? 15 : 0;
      
      let cakeColor = '#D2691E';
      if (integrity < 0.5) {
        cakeColor = '#8B4513';
      } else if (integrity < 0.8) {
        cakeColor = '#A0522D';
      }
      
      const cakeGradient = ctx.createLinearGradient(x - 50, y - 40 + pressDepth, x + 50, y + pressDepth);
      cakeGradient.addColorStop(0, cakeColor);
      cakeGradient.addColorStop(1, integrity < 0.5 ? '#5D3A1A' : '#8B4513');
      
      ctx.beginPath();
      ctx.rect(x - 50, y - 40 + pressDepth, 100, 40 - pressDepth);
      ctx.fillStyle = cakeGradient;
      ctx.fill();
      ctx.strokeStyle = '#5D3A1A';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (isImpacting) {
        addParticles(x, y - 20, 8, 'dust');
        if (integrity < 0.8) {
          addParticles(x, y - 20, 5, 'oil');
        }
      }

      if (integrity < 0.8) {
        ctx.strokeStyle = '#3D2A1A';
        ctx.lineWidth = 1;
        const crackCount = Math.floor((1 - integrity) * 15);
        for (let i = 0; i < crackCount; i++) {
          const startX = x - 45 + Math.random() * 90;
          const startY = y - 35 + pressDepth + Math.random() * 30;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          
          let cx = startX;
          let cy = startY;
          for (let j = 0; j < 3; j++) {
            cx += (Math.random() - 0.5) * 20;
            cy += (Math.random() - 0.5) * 15;
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
        }
      }

      ctx.fillStyle = '#5D3A1A';
      ctx.font = 'bold 12px serif';
      ctx.textAlign = 'center';
      ctx.fillText('榨油槽', x, y - 15 + pressDepth);

      if (isOverloaded) {
        ctx.font = 'bold 14px serif';
        ctx.fillStyle = '#FF0000';
        ctx.fillText('⚠️ 破碎！', x, y + 30);
      }

      const containerGradient = ctx.createLinearGradient(x + 60, y - 50, x + 100, y + 20);
      containerGradient.addColorStop(0, '#A0522D');
      containerGradient.addColorStop(1, '#6B4423');
      
      ctx.beginPath();
      ctx.rect(x + 60, y - 50, 40, 70);
      ctx.fillStyle = containerGradient;
      ctx.fill();
      ctx.strokeStyle = '#3D2A1A';
      ctx.lineWidth = 2;
      ctx.stroke();

      const oilGradient = ctx.createLinearGradient(x + 65, y - 45, x + 95, y + 15);
      oilGradient.addColorStop(0, '#FFD700');
      oilGradient.addColorStop(1, '#B8860B');
      ctx.fillStyle = oilGradient;
      ctx.fillRect(x + 65, y - 45, 30, 60);

      ctx.fillStyle = '#FFF8DC';
      ctx.font = '10px serif';
      ctx.textAlign = 'center';
      ctx.fillText('油', x + 80, y - 5);

      ctx.beginPath();
      ctx.moveTo(x + 80, y + 15);
      ctx.lineTo(x + 80, y + 100);
      ctx.strokeStyle = '#6B4423';
      ctx.lineWidth = 4;
      ctx.stroke();

      const collectorGradient = ctx.createLinearGradient(x + 50, y + 100, x + 110, y + 140);
      collectorGradient.addColorStop(0, '#CD853F');
      collectorGradient.addColorStop(1, '#8B4513');
      
      ctx.beginPath();
      ctx.rect(x + 50, y + 100, 60, 40);
      ctx.fillStyle = collectorGradient;
      ctx.fill();
      ctx.strokeStyle = '#5D3A1A';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    };

    const drawOilDrops = (drops: Array<{ x: number; y: number; size: number }>) => {
      ctx.save();
      drops.forEach(drop => {
        ctx.beginPath();
        ctx.ellipse(drop.x, drop.y, drop.size, drop.size * 1.5, 0, 0, Math.PI * 2);
        const gradient = ctx.createRadialGradient(
          drop.x - drop.size * 0.3, drop.y - drop.size * 0.3, 0,
          drop.x, drop.y, drop.size
        );
        gradient.addColorStop(0, '#FFD700');
        gradient.addColorStop(1, '#DAA520');
        ctx.fillStyle = gradient;
        ctx.fill();
      });
      ctx.restore();
    };

    const drawGround = () => {
      const gradient = ctx.createLinearGradient(0, CANVAS_HEIGHT - 80, 0, CANVAS_HEIGHT);
      gradient.addColorStop(0, '#8B7355');
      gradient.addColorStop(1, '#5D4E37');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, CANVAS_HEIGHT - 80, CANVAS_WIDTH, 80);

      for (let i = 0; i < CANVAS_WIDTH; i += 30) {
        ctx.beginPath();
        ctx.moveTo(i, CANVAS_HEIGHT - 80);
        ctx.lineTo(i + 15, CANVAS_HEIGHT - 70);
        ctx.strokeStyle = '#6B5344';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (let i = 0; i < 20; i++) {
        const gx = 50 + Math.random() * (CANVAS_WIDTH - 100);
        const gy = CANVAS_HEIGHT - 60 + Math.random() * 40;
        ctx.beginPath();
        ctx.arc(gx, gy, 2 + Math.random() * 3, 0, Math.PI * 2);
        ctx.fillStyle = '#4A3F2F';
        ctx.fill();
      }
    };

    const drawFrame = () => {
      const frameGradient = ctx.createLinearGradient(180, 150, 200, 420);
      frameGradient.addColorStop(0, '#8B5A2B');
      frameGradient.addColorStop(1, '#5D3A1A');
      
      ctx.fillStyle = frameGradient;
      ctx.fillRect(180, 150, 20, 270);
      ctx.fillRect(380, 150, 20, 270);

      const topBeamGradient = ctx.createLinearGradient(175, 140, 405, 160);
      topBeamGradient.addColorStop(0, '#A0522D');
      topBeamGradient.addColorStop(1, '#6B4423');
      ctx.fillStyle = topBeamGradient;
      ctx.fillRect(175, 140, 230, 20);

      ctx.beginPath();
      ctx.moveTo(175, 140);
      ctx.lineTo(150, 160);
      ctx.lineTo(150, 420);
      ctx.lineTo(180, 420);
      ctx.closePath();
      const sideGradient = ctx.createLinearGradient(150, 160, 180, 420);
      sideGradient.addColorStop(0, '#8B5A2B');
      sideGradient.addColorStop(1, '#5D3A1A');
      ctx.fillStyle = sideGradient;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(405, 140);
      ctx.lineTo(430, 160);
      ctx.lineTo(430, 420);
      ctx.lineTo(400, 420);
      ctx.closePath();
      ctx.fill();

      const pivotGradient = ctx.createRadialGradient(290, 140, 0, 290, 140, 20);
      pivotGradient.addColorStop(0, '#6B4423');
      pivotGradient.addColorStop(1, '#3D2A1A');
      ctx.fillStyle = pivotGradient;
      ctx.beginPath();
      ctx.arc(290, 140, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2A1A0A';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    const animate = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const deltaTime = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;

      if (isRunning) {
        updateSimulation(deltaTime);
      }

      updateParticles();

      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      const skyGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      skyGradient.addColorStop(0, '#87CEEB');
      skyGradient.addColorStop(0.6, '#B0E0E6');
      skyGradient.addColorStop(1, '#E0F0FF');
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.beginPath();
      ctx.arc(680, 80, 40, 0, Math.PI * 2);
      const sunGradient = ctx.createRadialGradient(680, 80, 0, 680, 80, 40);
      sunGradient.addColorStop(0, '#FFFF00');
      sunGradient.addColorStop(1, '#FFA500');
      ctx.fillStyle = sunGradient;
      ctx.fill();

      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(100 + i * 150, 60 + (i % 2) * 30, 25, 0, Math.PI * 2);
        ctx.arc(130 + i * 150, 55 + (i % 2) * 30, 30, 0, Math.PI * 2);
        ctx.arc(160 + i * 150, 60 + (i % 2) * 30, 25, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.moveTo(0, 350);
      ctx.quadraticCurveTo(100, 280, 200, 330);
      ctx.quadraticCurveTo(300, 380, 400, 320);
      ctx.quadraticCurveTo(500, 260, 600, 310);
      ctx.quadraticCurveTo(700, 360, 800, 300);
      ctx.lineTo(800, 500);
      ctx.lineTo(0, 500);
      ctx.closePath();
      ctx.fillStyle = '#228B22';
      ctx.fill();

      for (let i = 0; i < 15; i++) {
        const tx = 50 + (i % 5) * 150 + (Math.floor(i / 5) * 80);
        const ty = 340 + (i % 3) * 20;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 5, ty - 15);
        ctx.lineTo(tx + 5, ty - 15);
        ctx.closePath();
        ctx.fillStyle = '#1A5F1A';
        ctx.fill();
      }

      const vibrateX = isImpacting ? (Math.random() - 0.5) * vibration * 8 : 0;
      const vibrateY = isImpacting ? (Math.random() - 0.5) * vibration * 8 : 0;

      ctx.save();
      ctx.translate(vibrateX, vibrateY);

      drawWaterFlow(100, 250, 80, waterFlow);
      drawWaterWheel(100, 250, 80, wheelAngle);
      drawFrame();
      drawHammer(290, 380, hammerPosition, hammerWeight);
      drawPressMechanism(480, 380, isImpacting, cakeIntegrity, simulationResult?.isOverloaded || false);
      drawOilDrops(oilDrops);
      drawParticles();
      drawGround();

      ctx.restore();

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [waterFlow, hammerWeight, isRunning, wheelAngle, hammerPosition, isImpacting, oilDrops, vibration, cakeIntegrity, simulationResult, updateSimulation]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="border-4 border-amber-800 rounded-lg shadow-2xl bg-sky-200"
      />
      {isImpacting && (
        <div className="absolute top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-lg animate-pulse font-bold">
          💥 撞击！
        </div>
      )}
      
      {simulationResult?.isOverloaded && (
        <div className="absolute top-16 right-4 bg-orange-600 text-white px-4 py-2 rounded-lg animate-bounce font-bold">
          ⚠️ 油饼破碎！
        </div>
      )}

      <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg text-sm">
        <div className="flex items-center gap-2">
          <span>油饼完整性:</span>
          <div className="w-24 h-3 bg-gray-600 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all ${
                cakeIntegrity >= 0.8 ? 'bg-green-500' : 
                cakeIntegrity >= 0.5 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${cakeIntegrity * 100}%` }}
            />
          </div>
          <span className={`font-bold ${
            cakeIntegrity >= 0.8 ? 'text-green-400' : 
            cakeIntegrity >= 0.5 ? 'text-yellow-400' : 'text-red-400'
          }`}>
            {(cakeIntegrity * 100).toFixed(0)}%
          </span>
        </div>
      </div>
    </div>
  );
}
