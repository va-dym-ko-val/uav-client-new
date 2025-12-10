import { PointInputOutput } from "./point";

export interface UAVInputOutput {
  id: number;
  start: PointInputOutput;
  end: PointInputOutput;
  servicePoints: PointInputOutput[];
  maxDistanceRange: number;
  recognitionRadius: number;
}
