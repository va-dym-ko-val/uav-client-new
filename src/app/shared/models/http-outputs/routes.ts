import { PointInputOutput } from "../http-inputs/point";
import { UAVInputOutput } from "../http-inputs/uav";

export interface RoutesOutput
{
  routes: RouteOutput[];
}

export interface RouteOutput
{
  uav: UAVInputOutput;
  segments: RouteSegment[];
}

export interface RouteSegment
{
  points: RouteSegmentPoint[];
  length: number;
  segmentType: number; // 0 - classic, 1 - smoothed
}

export interface RouteSegmentPoint
{
  mapCoordinates: PointInputOutput;
  displayCoordinates: PointInputOutput;
  type: number;
}
