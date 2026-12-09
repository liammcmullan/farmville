import React from 'react';
import { CROP_MAP } from '../data/crops';
import { ARTISAN_RECIPES, GOOD_MAP, RECIPE_MAP, STRUCTURE_MAP } from '../data/farmExtras';
import {
  ArtisanBuildingId,
  CropId,
  GoodId,
  PlacedStructure,
  RecipeId,
} from '../types/game';

interface CraftingModalProps {
  building: PlacedStructure;
  harvest: Record<CropId, number>;
  goods: Record<GoodId, number>;
  onStartCraft: (structureUid: number, recipeId: RecipeId) => void;
  onCollectCraft: (structureUid: number) => void;
  onClose: () => void;
}

export const CraftingModal: React.FC<CraftingModalProps> = ({
  building,
  harvest,
  goods,
  onStartCraft,
  onCollectCraft,
  onClose,
}) => {
  const bType = building.type as ArtisanBuildingId;
  const bDef = STRUCTURE_MAP[bType];
  const recipes = ARTISAN_RECIPES.filter((r) => r.building === bType);
  const activeJob = building.crafting;
  const activeRecipe = activeJob ? RECIPE_MAP[activeJob.recipeId] : null;
  const isReady = Boolean(activeJob && activeJob.progress >= 1);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>
              {bDef.emoji} {bDef.name}
            </h2>
          </div>
          <button className="btn-wood" style={{ padding: '4px 12px' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {activeJob && activeRecipe && (
            <div
              className="crop-card"
              style={{
                marginBottom: 16,
                borderColor: isReady ? '#16a34a' : '#eab308',
                background: isReady ? '#f0fdf4' : '#fefce8',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 28 }}>{activeRecipe.emoji}</span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>
                      {isReady ? `${activeRecipe.name} Ready!` : `Crafting ${activeRecipe.name}…`}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>
                      Sells for 🪙 {activeRecipe.sellPrice} · ⭐ +{activeRecipe.xp} XP
                    </div>
                  </div>
                </div>
                {isReady ? (
                  <button
                    className="btn-primary"
                    style={{ padding: '8px 16px', fontSize: 14 }}
                    onClick={() => onCollectCraft(building.uid)}
                  >
                    🧺 Collect {activeRecipe.emoji}
                  </button>
                ) : (
                  <span style={{ fontWeight: 900, fontSize: 15, color: '#a16207' }}>
                    {Math.round(activeJob.progress * 100)}%
                  </span>
                )}
              </div>
              {!isReady && (
                <div className="progress-track" style={{ height: 10, background: 'rgba(0,0,0,0.12)' }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(100, Math.round(activeJob.progress * 100))}%` }}
                  />
                </div>
              )}
            </div>
          )}

          <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--muted)', fontWeight: 700 }}>
            Turn your farm&apos;s raw harvests into high-value artisan goods! Sell them at the Barn or
            deliver them on the Town Order Board for huge bonuses.
          </p>

          <div style={{ display: 'grid', gap: 12 }}>
            {recipes.map((recipe) => {
              const canCraft =
                !activeJob &&
                recipe.ingredients.every((ing) => {
                  const have =
                    ing.itemType === 'crop'
                      ? harvest[ing.id as CropId] || 0
                      : goods[ing.id as GoodId] || 0;
                  return have >= ing.qty;
                });

              return (
                <div key={recipe.id} className="crop-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 28 }}>{recipe.emoji}</span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16 }}>{recipe.name}</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#15803d' }}>
                          💰 Sells {recipe.sellPrice} 🪙 · ⏱ {recipe.craftSeconds}s · ⭐ +{recipe.xp} XP
                        </div>
                      </div>
                    </div>

                    <button
                      className="btn-primary"
                      style={{ padding: '8px 16px', fontSize: 13 }}
                      disabled={!canCraft}
                      onClick={() => onStartCraft(building.uid, recipe.id)}
                    >
                      {activeJob ? 'Busy' : '🔥 Craft'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {recipe.ingredients.map((ing) => {
                      const have =
                        ing.itemType === 'crop'
                          ? harvest[ing.id as CropId] || 0
                          : goods[ing.id as GoodId] || 0;
                      const met = have >= ing.qty;
                      const emoji =
                        ing.itemType === 'crop'
                          ? CROP_MAP[ing.id as CropId].emoji
                          : GOOD_MAP[ing.id as GoodId].emoji;
                      const name =
                        ing.itemType === 'crop'
                          ? CROP_MAP[ing.id as CropId].plural
                          : GOOD_MAP[ing.id as GoodId].name;

                      return (
                        <div
                          key={`${ing.itemType}:${ing.id}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            borderRadius: 10,
                            fontSize: 12,
                            fontWeight: 800,
                            background: met ? '#dcfce7' : '#f3e4c3',
                            color: met ? '#166534' : '#4a2b13',
                            border: `2px solid ${met ? '#4ade80' : '#d4bc92'}`,
                          }}
                        >
                          <span>{emoji}</span>
                          <span>{name}</span>
                          <span>
                            {have}/{ing.qty}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
