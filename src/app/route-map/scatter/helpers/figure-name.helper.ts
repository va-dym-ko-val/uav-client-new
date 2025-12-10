import { Figure } from "../models/figure.model";

export const figureName: Record<Figure, string> = {
  [Figure.Target]: 'Ціль',
  [Figure.Start]: 'Cтарт',
  [Figure.Finish]: 'Фініш',
  [Figure.Service]: 'Сервіс'
};