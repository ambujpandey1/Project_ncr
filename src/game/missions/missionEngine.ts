import { distance2D } from "../world/geo";
import { MISSIONS } from "./missionDefinitions";
import type { MissionDefinition, MissionStatus } from "../types";

export function getMissionStatus(
  mission: MissionDefinition,
  completedIds: string[],
  activeId: string | null
): MissionStatus {
  if (completedIds.includes(mission.id)) return "completed";
  if (activeId === mission.id) return "active";
  if (mission.requiresMissionId && !completedIds.includes(mission.requiresMissionId)) {
    return "locked";
  }
  return "available";
}

export function getNextRecommendedMission(completedIds: string[]): MissionDefinition | null {
  for (const mission of MISSIONS) {
    if (completedIds.includes(mission.id)) continue;
    if (!mission.requiresMissionId || completedIds.includes(mission.requiresMissionId)) {
      return mission;
    }
  }
  return null;
}

export interface MissionCheckInput {
  mission: MissionDefinition;
  playerX: number;
  playerZ: number;
  inVehicle: boolean;
  collectiblesFoundCount: number;
  stage: "to_start" | "to_destination";
  remainingTimeSec: number | null;
}

export type MissionCheckResult =
  | { type: "none" }
  | { type: "advance_to_destination" }
  | { type: "complete" }
  | { type: "fail"; reason: string };

/**
 * Pure reusable mission evaluator independent of React or Three.js.
 */
export function evaluateMissionProgress(input: MissionCheckInput): MissionCheckResult {
  const { mission, playerX, playerZ, inVehicle, collectiblesFoundCount, stage, remainingTimeSec } =
    input;

  if (remainingTimeSec !== null && remainingTimeSec <= 0) {
    return { type: "fail", reason: "Time expired! Try again from the Missions menu." };
  }

  if (mission.collectibleCount && collectiblesFoundCount >= mission.collectibleCount) {
    return { type: "complete" };
  }

  if (stage === "to_start") {
    const dist = distance2D(playerX, playerZ, mission.start.x, mission.start.z);
    if (dist <= mission.start.radius) {
      return { type: "advance_to_destination" };
    }
    return { type: "none" };
  }

  if (!mission.collectibleCount) {
    const dist = distance2D(playerX, playerZ, mission.destination.x, mission.destination.z);
    if (dist <= mission.destination.radius) {
      if (mission.requireVehicle && !inVehicle) {
        return { type: "none" };
      }
      return { type: "complete" };
    }
  }

  return { type: "none" };
}
