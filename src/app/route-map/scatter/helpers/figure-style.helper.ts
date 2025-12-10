import { Figure } from "../models/figure.model";

export const figureStyle: Record<Figure, { color: string, opacity: number }> = {
  [Figure.Target]: { color: '#369FFF', opacity: 1.0 },
  [Figure.Start]: { color: '#46CEAE', opacity: 1.0 },
  [Figure.Finish]: { color: '#FB623E', opacity: 1.0 },
  [Figure.Service]: { color: '#887BFF', opacity: 1.0 }
};