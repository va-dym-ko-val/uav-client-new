import { Color } from "@angular-material-components/color-picker";

export interface UAV {
  id: number;
  name: string;
  color: Color;
  maxDistance: number;
  maxRecognitionDistance: number;
}

export const defaultUAV: UAV = {
  id: 0,
  name: "Назва БПЛА",
  color: new Color(1, 2, 3),
  maxDistance: 0,
  maxRecognitionDistance: 0
};