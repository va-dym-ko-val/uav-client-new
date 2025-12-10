import { PointInputOutput } from './../shared/models/http-inputs/point';
import { RouteBuilderService } from './../shared/services/route-builder.service';
import { Component, OnInit, ViewChild } from '@angular/core';
import { RouteMapComponent } from "../route-map/route-map.component";
import { UavListComponent } from "../uav-list/uav-list.component";
import { ProgressFooterComponent } from "../progress-footer/progress-footer.component";
import { UAV } from '../uav-list/models/uav.model';
import { ScatterItem } from '../route-map/scatter/scatter.component';
import { figureStyle } from '../route-map/scatter/helpers/figure-style.helper';
import { Figure, FigureNumberMap } from '../route-map/scatter/models/figure.model';
import { Stage } from '../progress-footer/models/stage.model';
import { UAVUpdateEventEmitter } from '../uav-list/models/uav-update-emitter.model';
import { AntColonyUavSettings } from '../shared/models/http-inputs/uav-settings';
import { ValidationStatusCode } from '../shared/services/validation-status-code.enum';
import { MatDialog } from '@angular/material/dialog';
import { ValidationDialogComponent, ValidationDialogData } from './validation-dialog/validation-dialog.component';
import { RouteOutput } from '../shared/models/http-outputs/routes';
import { ChartLine } from '../route-map/scatter/models/chart-line.model';
import { CommonModule } from '@angular/common';
import { StatisticsFooterComponent } from '../statistics-footer/statistics-footer.component';

@Component({
  selector: 'app-main-page',
  standalone: true,
  imports: [RouteMapComponent, UavListComponent, ProgressFooterComponent, CommonModule, StatisticsFooterComponent],
  templateUrl: './main-page.component.html',
  styleUrl: './main-page.component.css'
})
export class MainPageComponent implements OnInit {
  uavs: UAV[] = [];
  points: ScatterItem[] = [];

  isCalcButtonClicked: boolean = false;
  activeUav: UAV | undefined;
  get calcIsAllowed() : boolean { return this.isUAVAdded && this.isTargetAdded && this.isServiceAdded };

  @ViewChild(RouteMapComponent) mapComponent!: RouteMapComponent;
  @ViewChild(UavListComponent) uavListComponent!: UavListComponent;

  results: RouteOutput[] = [];

  viewMode: boolean = false;

  settings: AntColonyUavSettings = {} as AntColonyUavSettings;

  get isUAVAdded()     { return this.uavs.length > 0; }
  get isTargetAdded()  { return this.points.some(x => x.symbol === Figure.Target); }
  get isServiceAdded() { return this.uavs.every(u => this.points.some(x => x.symbol === Figure.Service && x.uavId === u.id)); }

  get stages(): Stage[] {
    return [
      { id: 1, name: 'Додати БПЛА',               completed: this.isUAVAdded },
      { id: 2, name: 'Додати ціль',               completed: this.isTargetAdded },
      { id: 3, name: 'Додати сервіси', completed: this.isServiceAdded },
      { id: 4, name: 'Готово!', completed: this.isUAVAdded && this.isTargetAdded && this.isServiceAdded }
    ];
  }

  ngOnInit(): void {
    this.points.forEach(point => {
      point.itemStyle = figureStyle[point.figure!];
    });
  }

  constructor(public dialog: MatDialog, private routeBuilderService: RouteBuilderService) { }

  clearData(): void {
    this.uavs = [];

    this.viewMode = false;

    if (this.uavListComponent) {
      this.uavListComponent.clear();
    }

    if (this.mapComponent) {
      this.mapComponent.clear();
    }
  }

  startCalc(): void {
    this.isCalcButtonClicked = true;

    const routeArguments: AntColonyUavSettings =
    {
      targets: this.points.filter(x => x.figure === Figure.Target).map(x =>
        ({
          x: x.value[0],
          y: x.value[1],
          type: FigureNumberMap[Figure.Target]
        })),
      uavs: this.uavs.map(x =>
        ({
          id: x.id,
          maxDistanceRange: x.maxDistance,
          recognitionRadius: x.maxRecognitionDistance,
          start: this.getInputOutputPoint(x.id, Figure.Start)[0],
          end: this.getInputOutputPoint(x.id, Figure.Finish)[0],
          servicePoints: this.getInputOutputPoint(x.id, Figure.Service)
       }))
    };

    this.settings = routeArguments;
    console.log('routeArguments', routeArguments)

    this.routeBuilderService.buildAntColonyUavRoutes(routeArguments)
    .subscribe({
      next: (res) => {
        console.log('Response:', res);
        this.showBuildRoutes(res);
        this.results = res;
        this.viewMode = true;
        this.activeUav = undefined;
         if (this.uavListComponent) {
          this.uavListComponent.clear();
        }
      },
      error: (err) => {
        console.error('Error building routes:', err);
        if (err.status == ValidationStatusCode.IncorectPositions)
        {
          console.log('Incorrect positions', err);
          this.openValidationDialog(err.error);
        }
      }
    });
  }

  updatePointsList(newPoints: ScatterItem[]): void {
    this.points = newPoints;
  }

  updateUavsList(updateEmitter: UAVUpdateEventEmitter): void {
    this.uavs = updateEmitter.uavs;
    this.activeUav = updateEmitter.activeUav;

    if (updateEmitter.action == 'edit' || updateEmitter.action == 'select'  || !this.mapComponent)
      return;

    if (updateEmitter.action == 'add') {
      this.mapComponent.addUavStartAndFinish(updateEmitter.actionUav);
    }
    else { // delete
      this.mapComponent.deleteUavStartAndFinish(updateEmitter.actionUav.id)
    }
  }

  openValidationDialog(data: { uavId: number, points: { x: number, y: number}[]}[]): void {
    let validationMessage: string = 'Деякі точки некоректно розташовані на мапі, для них може не вистачити ресурсу, щоб дістатись необхідної точки далі.\n';

    data.forEach(element => {
      validationMessage += '\n';

      const uavName = this.uavs.find(x => x.id === element.uavId)?.name;
      validationMessage += `Для ${uavName}:\n`;

      element.points.forEach(point => {
        validationMessage += `(X: ${point.x}, Y: ${point.y})\n`;
      });
    });

    this.dialog.open(ValidationDialogComponent, {
          width: '500px',
          data: {
            text: validationMessage
          } as ValidationDialogData
        });
  }

  getInputOutputPoint(uavId: number, pointType: Figure): PointInputOutput[] {
    const scatterItems = this.points.filter(p => p.uavId === uavId && p.figure === pointType);

    return scatterItems.map(x =>
        ({
          x: x.value[0],
          y: x.value[1],
          type: FigureNumberMap[pointType]
        }));
  }

  showBuildRoutes(routes: RouteOutput[]): void {
    const lines: ChartLine[] = []

     routes.forEach(route => {
        const totalSegments = route.segments.length;

        route.segments.forEach((segment, index) => {
          const segmentPoints = segment.points.map(p => p.displayCoordinates);
          const uav = this.uavs.find(x => x.id === route.uav.id);

          lines.push({
            name: `${index + 1}/${totalSegments}
            <br><br>Тип: ${segment.segmentType === 0 ? 'Класичний' : 'Згладжений'} сегмент
            <br><br>${uav?.name}
            <br><br>${segmentPoints.map((p, i) => i === segmentPoints.length - 1 ? `(${p.x.toFixed(2)}, ${p.y.toFixed(2)})` : `(${p.x.toFixed(2)}, ${p.y.toFixed(2)}) →`)}
            <br><br>Довжина: ${segment.length.toFixed(3)}`,
            data: segmentPoints.map(p => [p.x, p.y]),
            mapInitialData: segment.points.map(p => p.mapCoordinates).map(p => [p.x, p.y]),
            color: uav?.color,
            uav: uav
          } as ChartLine);
        });
      });

    this.mapComponent.buildRoutesOnMap(lines);
  }
}
