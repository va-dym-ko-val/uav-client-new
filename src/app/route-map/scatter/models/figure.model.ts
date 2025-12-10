export enum Figure
{
  Target = 'circle',
  Start = 'triangle-start',
  Finish = 'triangle-finish',
  Service = 'diamond'
}

export const FigureNumberMap: Record<Figure, number> = {
    [Figure.Target]: 0,
    [Figure.Start]: 1,
    [Figure.Finish]: 2,
    [Figure.Service]: 3,
};
