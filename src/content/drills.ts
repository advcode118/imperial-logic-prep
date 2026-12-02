import { M1_DRILLS } from './drills/m1';
import { M2_DRILLS } from './drills/m2';
import { M3_DRILLS } from './drills/m3';
import { M4_DRILLS } from './drills/m4';
import { M5_DRILLS } from './drills/m5';
import { Drill } from './types';

export const DRILLS: Drill[] = [...M1_DRILLS, ...M2_DRILLS, ...M3_DRILLS, ...M4_DRILLS, ...M5_DRILLS];

export function getDrillsForModule(moduleId: string): Drill[] {
  return DRILLS.filter((d) => d.moduleId === moduleId);
}

export function getDrillById(moduleId: string, drillId: string): Drill | undefined {
  return DRILLS.find((d) => d.moduleId === moduleId && d.id === drillId);
}
