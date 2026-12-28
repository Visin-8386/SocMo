import type { CareerBlueprint } from "@/types/career";
import { chefBlueprint } from "./chef";

/**
 * Registry đa ngành: careerId -> CareerBlueprint.
 * Thêm nghề 02 = thêm file data mới + đăng ký vào đây, không sửa khung giao diện.
 */
export const careerRegistry: Record<string, CareerBlueprint> = {
  chef: chefBlueprint,
};

export function getCareerBlueprint(careerId: string): CareerBlueprint {
  return careerRegistry[careerId] ?? chefBlueprint;
}

export const DEFAULT_CAREER_ID = "chef";
