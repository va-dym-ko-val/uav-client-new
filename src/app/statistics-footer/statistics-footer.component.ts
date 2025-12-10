import { Component, Input, OnInit } from '@angular/core';
import { RouteOutput, RouteSegmentPoint } from '../shared/models/http-outputs/routes';
import { AntColonyUavSettings } from '../shared/models/http-inputs/uav-settings';
import { UAV } from '../uav-list/models/uav.model';
import { Figure, FigureNumberMap } from '../route-map/scatter/models/figure.model';
import { CommonModule, DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-statistics-footer',
  standalone: true,
  imports: [DecimalPipe, CommonModule],
  templateUrl: './statistics-footer.component.html',
  styleUrl: './statistics-footer.component.css'
})
export class StatisticsFooterComponent implements OnInit {
  @Input() settings: AntColonyUavSettings = {} as AntColonyUavSettings;
  @Input() resultRoutes: RouteOutput[] = [];
  @Input() namedUav: UAV[] = [];

  longestRouteUav: UAV = {} as UAV;
  longestRouteLength: number = 0;

  shortestRouteUav: UAV = {} as UAV;
  shortestRouteLength: number = 0;

  coveredTargets: { uav: UAV, targets: RouteSegmentPoint[] }[] = [];
  coveredTargetsTotal: number = 0;
  totalTargetsInitial: number = 0;

  allServicesCovered: RouteSegmentPoint[] = [];
  coveredServicesTotal: number = 0;
  totalServicesInitial: number = 0;

  ngOnInit() {
    const longestRoute = this.resultRoutes.reduce((maxRoute, currentRoute) => {
        const maxDistance = maxRoute.segments.reduce((s, x) => s + x.length, 0);
        const currentDistance = currentRoute.segments.reduce((s, x) => s + x.length, 0);

        return currentDistance > maxDistance ? currentRoute : maxRoute;
    });

    this.longestRouteUav = this.namedUav.find(x => x.id === longestRoute.uav.id)!;
    this.longestRouteLength = longestRoute.segments.reduce((s, x) => s + x.length, 0);

     const shortestRoute = this.resultRoutes.reduce((minRoute, currentRoute) => {
        const minDistance = minRoute.segments.reduce((s, x) => s + x.length, 0);
        const currentDistance = currentRoute.segments.reduce((s, x) => s + x.length, 0);

        return currentDistance < minDistance ? currentRoute : minRoute;
    });

    this.shortestRouteUav = this.namedUav.find(x => x.id === shortestRoute.uav.id)!;
    this.shortestRouteLength = shortestRoute.segments.reduce((s, x) => s + x.length, 0);

    console.log('resultRoutes - start')
    this.resultRoutes.forEach(route => {
      console.log('route.segments', route.segments)
      const targetsCovered = route.segments.flatMap(x => x.points)
      .filter(p => p.mapCoordinates.type == FigureNumberMap[Figure.Target]);

      const namedUav = this.namedUav.find(x => x.id === route.uav.id)!;

      var targetsCoveredUnique = this.getUniquePoints(targetsCovered);
      console.log('targetsCoveredUnique for: ' + namedUav.name, targetsCoveredUnique);

      this.coveredTargets.push({ uav: namedUav, targets: targetsCoveredUnique });

      const servicesCovered = route.segments.flatMap(x => x.points)
      .filter(p => p.mapCoordinates.type == FigureNumberMap[Figure.Service]);

      servicesCovered.forEach(element => {
        this.allServicesCovered.push(element);
      });
    });

    this.coveredTargetsTotal = this.getUniquePoints(this.coveredTargets.flatMap(x => x.targets)).length;
    this.totalTargetsInitial = this.settings.targets.filter(x => x.type === FigureNumberMap[Figure.Target]).length;

    this.totalServicesInitial = this.settings.uavs.flatMap(x => x.servicePoints).filter(x => x.type === FigureNumberMap[Figure.Service]).length;
    this.coveredServicesTotal = this.getUniquePoints(this.allServicesCovered).length;
  }

  private getUniquePoints(points: RouteSegmentPoint[]): RouteSegmentPoint[] {
    const seen = new Set<string>();
    const result: RouteSegmentPoint[] = [];

    /*var targetPoints = points.filter(x => x.type === FigureNumberMap[Figure.Target]);*/

    for (const p of points) {
        const key = `${p.displayCoordinates.x},${p.displayCoordinates.y}`;
        if (!seen.has(key)) {
            seen.add(key);
            result.push(p);
        }
    }

    return result;
}
}
