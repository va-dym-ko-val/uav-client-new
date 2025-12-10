import { UAV } from "./uav.model";
import { UpdateAction } from "./update-action.model";

export interface UAVUpdateEventEmitter {
  uavs: UAV[];
  action: UpdateAction;
  actionUav: UAV;
  activeUav: UAV;
}