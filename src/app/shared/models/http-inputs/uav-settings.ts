import { PointInputOutput } from "./point";
import { UAVInputOutput } from "./uav";

export interface Settings
{
  targets: PointInputOutput[];
}

export interface UavSettings extends Settings
{
  uavs: UAVInputOutput[];
}


export interface AntColonyUavSettings extends UavSettings
{

}
