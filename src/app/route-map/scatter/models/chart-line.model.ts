import { Color } from "@angular-material-components/color-picker";
import { UAV } from "../../../uav-list/models/uav.model";

export interface ChartLine
{
  name: string,
  data: [number, number][],
  mapInitialData:  [number, number][],
  color: Color,
  uav: UAV
}
