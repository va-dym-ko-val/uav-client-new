import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ScatterComponent, ScatterItem } from './scatter/scatter.component';
import { UAV } from '../uav-list/models/uav.model';
import { ChartLine } from './scatter/models/chart-line.model';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-route-map',
  standalone: true,
  imports: [ScatterComponent, CommonModule],
  templateUrl: './route-map.component.html',
  styleUrl: './route-map.component.css'
})
export class RouteMapComponent {
  @Input() viewMode: boolean = false;
  @Input() points: ScatterItem[] = [];
  @Input() activeUav: UAV | undefined;

  @Output() pointsUpdated = new EventEmitter<ScatterItem[]>();

  @ViewChild(ScatterComponent) scatterComponent!: ScatterComponent;

  hideNotIncludedObjects: boolean = false;
  uavsToShowResultsFor: UAV[] = [];
  uavs: UAV[] = [];

  oneMoreTime: boolean = false;

  notifyAboutPointsUpdate(newPoints: ScatterItem[]): void {
    this.pointsUpdated.emit(newPoints);
  }

  addUavStartAndFinish(uav: UAV): void {
     if (this.scatterComponent) {
      this.uavs.push(uav)
      this.uavsToShowResultsFor.push(uav)
      this.scatterComponent.addUavStartAndFinish(uav);
    }
  }

  deleteUavStartAndFinish(uavId: number): void {
     if (this.scatterComponent) {
      this.uavs = this.uavs.filter(x => x.id !== uavId)
      this.uavsToShowResultsFor = this.uavsToShowResultsFor.filter(x => x.id !== uavId)
      this.scatterComponent.deleteUavStartAndFinish(uavId);
    }
  }

  clear(): void {
    if (!this.scatterComponent) return;

    this.scatterComponent.clear$().subscribe(() => {
    this.oneMoreTime = true;
  } );
  }

  buildRoutesOnMap(lines: ChartLine[]): void {
    this.scatterComponent.buildRoutesOnMap(lines);
  }

  updateHideNotIncludedObjects(): void {
    this.hideNotIncludedObjects = !this.hideNotIncludedObjects;
  }

  isUavChosenToShow(uav: UAV): boolean {
    return this.uavsToShowResultsFor.some(x => x.id === uav.id);
  }

  chooseUAV(uav: UAV): void {
    if (this.uavsToShowResultsFor.some(x => x.id === uav.id))
    {
      this.uavsToShowResultsFor = this.uavsToShowResultsFor.filter(x => x.id != uav.id);
    }
    else
    {
      this.uavsToShowResultsFor = [...this.uavsToShowResultsFor, uav];
    }
    console.log(this.uavsToShowResultsFor);
  }
}
