import React, { useEffect, useRef } from 'react';
import { getGrowthStage, isCropWithered } from '../data/crops';
import { Camera, gridToWorld } from '../engine/iso';
import { AnimalEntity, FarmerEntity, PlacedStructure, TileData } from '../types/game';

interface MinimapProps {
  gridRef: React.MutableRefObject<TileData[][]>;
  animalsRef: React.MutableRefObject<AnimalEntity[]>;
  structuresRef: React.MutableRefObject<PlacedStructure[]>;
  farmerRef: React.MutableRefObject<FarmerEntity>;
  cameraRef: React.MutableRefObject<Camera>;
  onJumpToGrid: (gx: number, gy: number) => void;
}

const SIZE = 132;

export const Minimap: React.FC<MinimapProps> = ({
  gridRef,
  animalsRef,
  structuresRef,
  farmerRef,
  cameraRef,
  onJumpToGrid,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let timer = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          if (canvas.width !== SIZE * dpr || canvas.height !== SIZE * dpr) {
            canvas.width = SIZE * dpr;
            canvas.height = SIZE * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, SIZE, SIZE);

          const grid = gridRef.current;
          const worldSize = grid.length || 24;
          const cell = SIZE / worldSize;

          for (let y = 0; y < worldSize; y++) {
            for (let x = 0; x < worldSize; x++) {
              const t = grid[y][x];
              let color = '#5ab83a';
              if (t.kind === 'water') color = '#38bdf8';
              else if (t.kind === 'path') color = '#d6c199';
              else if (t.kind === 'barn') color = '#dc2626';
              else if (t.kind === 'market') color = '#f59e0b';
              else if (t.kind === 'plowed') {
                color = '#7c4d29';
                if (t.crop) {
                  if (isCropWithered(t.crop)) {
                    color = '#78716c';
                  } else {
                    const st = getGrowthStage(t.crop.progress);
                    color = st === 3 ? '#facc15' : '#22c55e';
                  }
                }
              } else if (t.tree) {
                color = t.tree.progress >= 1 ? '#fb923c' : '#15803d';
              } else if (t.decor === 'tree') {
                color = '#166534';
              }

              ctx.fillStyle = color;
              ctx.fillRect(x * cell, y * cell, cell + 0.4, cell + 0.4);
            }
          }

          // Placed structures (fences, gates, chicken coops, livestock pastures)
          for (const st of structuresRef.current) {
            if (st.type === 'fence') {
              ctx.fillStyle = '#d97706';
              ctx.fillRect(st.x * cell, st.y * cell, cell, cell);
            } else if (st.type === 'gate') {
              ctx.fillStyle = st.open ? '#fef08a' : '#f59e0b';
              ctx.fillRect(st.x * cell, st.y * cell, cell, cell);
            } else if (st.type === 'sprinkler') {
              ctx.fillStyle = '#38bdf8';
              ctx.fillRect(st.x * cell, st.y * cell, cell, cell);
            } else if (st.type === 'scarecrow') {
              ctx.fillStyle = '#facc15';
              ctx.fillRect(st.x * cell, st.y * cell, cell, cell);
            } else if (
              st.type === 'creamery' ||
              st.type === 'bakery' ||
              st.type === 'press' ||
              st.type === 'loom'
            ) {
              ctx.fillStyle = st.crafting && st.crafting.progress >= 1 ? '#fde047' : '#a855f7';
              ctx.fillRect(st.x * cell, st.y * cell, cell * 2, cell * 2);
            } else if (st.type === 'cobble_path') {
              ctx.fillStyle = '#d6c199';
              ctx.fillRect(st.x * cell, st.y * cell, cell, cell);
            } else if (st.type === 'flowerbed') {
              ctx.fillStyle = '#f472b6';
              ctx.fillRect(st.x * cell, st.y * cell, cell, cell);
            } else if (st.type === 'silo') {
              ctx.fillStyle = '#dc2626';
              ctx.fillRect(st.x * cell, st.y * cell, cell * 2, cell * 2);
            } else if (st.type === 'windmill') {
              ctx.fillStyle = '#0ea5e9';
              ctx.fillRect(st.x * cell, st.y * cell, cell * 2, cell * 2);
            } else if (st.type === 'coop') {
              ctx.fillStyle = '#ea580c';
              ctx.fillRect(st.x * cell, st.y * cell, cell * 2, cell * 2);
            } else if (st.type === 'pasture') {
              ctx.strokeStyle = '#d97706';
              ctx.lineWidth = 1.6;
              ctx.strokeRect(st.x * cell, st.y * cell, cell * 4, cell * 4);
            }
          }

          // Roaming farm animals
          for (const a of animalsRef.current) {
            ctx.fillStyle = a.progress >= 1 ? '#fde047' : '#f472b6';
            ctx.beginPath();
            ctx.arc((a.x + 0.5) * cell, (a.y + 0.5) * cell, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Farmer dot
          const f = farmerRef.current;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc((f.x + 0.5) * cell, (f.y + 0.5) * cell, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc((f.x + 0.5) * cell, (f.y + 0.5) * cell, 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Approximate camera center marker
          const cam = cameraRef.current;
          // Reverse worldToGrid for camera center
          const gx = (cam.x / 56 + cam.y / 28) / 2;
          const gy = (cam.y / 28 - cam.x / 56) / 2;
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1.4;
          const box = Math.max(20, 44 / cam.zoom);
          ctx.strokeRect(
            (gx + 0.5) * cell - box / 2,
            (gy + 0.5) * cell - box / 2,
            box,
            box,
          );
        }
      }
      timer = window.setTimeout(draw, 180);
    };
    draw();
    return () => window.clearTimeout(timer);
  }, [gridRef, animalsRef, structuresRef, farmerRef, cameraRef]);

  const draggingRef = useRef(false);

  const jumpFromPointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const worldSize = gridRef.current.length || 24;
    const rect = e.currentTarget.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * worldSize);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * worldSize);
    const clampedX = Math.max(0, Math.min(worldSize - 1, gx));
    const clampedY = Math.max(0, Math.min(worldSize - 1, gy));
    void gridToWorld;
    onJumpToGrid(clampedX, clampedY);
  };

  const displaySize = gridRef.current.length || 24;

  return (
    <div className="minimap-wrap" title="Click or drag on the minimap to pan camera">
      <div className="minimap-title">
        🗺️ Farm Map ({displaySize}×{displaySize})
      </div>
      <canvas
        ref={canvasRef}
        onMouseDown={(e) => {
          draggingRef.current = true;
          jumpFromPointer(e);
        }}
        onMouseMove={(e) => {
          if (draggingRef.current) jumpFromPointer(e);
        }}
        onMouseUp={() => {
          draggingRef.current = false;
        }}
        onMouseLeave={() => {
          draggingRef.current = false;
        }}
        style={{
          width: SIZE,
          height: SIZE,
          borderRadius: 8,
          cursor: 'pointer',
          display: 'block',
        }}
      />
    </div>
  );
};
