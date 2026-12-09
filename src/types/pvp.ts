import { MarketBulletin, OrderRequirement } from './game';

export interface PvpPlayer {
  id: string;
  name: string;
  farmName: string;
  isHost: boolean;
  isAi: boolean;
  coins: number;
  totalEarned: number;
  totalHarvested: number;
  goldRushWins: number;
  level: number;
}

export interface GoldRushOrder {
  id: number;
  title: string;
  requirements: OrderRequirement[];
  rewardCoins: number;
  rewardXp: number;
  expiresAt: number;
}

export interface PvpRoomState {
  code: string;
  status: 'waiting' | 'playing' | 'finished';
  durationMinutes: number;
  pranksEnabled: boolean;
  includeAiRival: boolean;
  hostId: string;
  startedAt: number | null;
  endsAt: number | null;
  marketBulletin: MarketBulletin;
  goldRushOrder: GoldRushOrder | null;
  players: PvpPlayer[];
}

export interface OpenRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  durationMinutes: number;
  pranksEnabled: boolean;
}

export type PrankType = 'crows' | 'gopher' | 'storm_cloud' | 'gate_caper';

export type PvpServerMessage =
  | { type: 'welcome'; clientId: string }
  | { type: 'rooms_list'; rooms: OpenRoomSummary[] }
  | { type: 'room_joined'; room: PvpRoomState }
  | { type: 'room_update'; room: PvpRoomState }
  | { type: 'match_started'; room: PvpRoomState }
  | { type: 'match_ended'; room: PvpRoomState }
  | {
      type: 'gold_rush_awarded';
      orderId: number;
      rewardCoins: number;
      rewardXp: number;
      title: string;
    }
  | { type: 'prank_received'; fromName: string; prankType: PrankType; crowCount?: number }
  | { type: 'event_toast'; text: string }
  | { type: 'error'; message: string };
