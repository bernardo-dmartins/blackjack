import { getCachedFood } from './foodApi';
import { LOCAL_FOODS, TACO_FOODS } from './localFoods';
import type { AppData, Food } from './types';

export function findFood(id: string, data: AppData): Food | undefined {
  return (
    getCachedFood(id) ??
    data.customFoods.find((f) => f.id === id) ??
    LOCAL_FOODS.find((f) => f.id === id) ??
    TACO_FOODS.find((f) => f.id === id) ??
    [...data.entries].reverse().find((e) => e.food.id === id)?.food
  );
}
