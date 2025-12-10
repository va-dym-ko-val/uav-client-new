import { Figure } from "../models/figure.model";

export const figureSymbol: Record<Figure, string> = {
  [Figure.Target]: 'circle',
  [Figure.Start]: 'triangle',
  [Figure.Finish]: 'triangle',
  [Figure.Service]: 'diamond'
};