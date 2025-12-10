import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ECharts, EChartsOption, graphic } from 'echarts';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { LineChart } from 'echarts/charts';
import { GridComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { TooltipComponent, TitleComponent } from 'echarts/components';
import { ScatterChart, CustomChart } from 'echarts/charts';
import { Figure } from './models/figure.model';
import { DataZoomComponent, DataZoomInsideComponent, DataZoomSliderComponent } from 'echarts/components';
import { figureName } from './helpers/figure-name.helper';
import { figureStyle } from './helpers/figure-style.helper';
import { ClickOutsideDirective } from '../../shared/directives/click-outside.directive';
import { AddDialogComponent, AddDialogData } from '../add-dialog/add-dialog.component';
import {
  MatDialog,
  DialogPosition
} from "@angular/material/dialog";
import { DEFAULT_SYMBOL_SIZE } from '../../default.settings.model';
import { debounceTime, Observable, of, takeUntil } from 'rxjs';
import { figureSymbol } from './helpers/figure-symbol.helper copy';
import { UAV } from '../../uav-list/models/uav.model';
import { ChartLine } from './models/chart-line.model';
import { trigger } from '@angular/animations';
echarts.use([BarChart, GridComponent, CanvasRenderer, TooltipComponent, TitleComponent, ScatterChart,
  DataZoomComponent, DataZoomInsideComponent, DataZoomSliderComponent, CustomChart, LineChart]);

export interface ScatterItem {
  id: number;
  value: [number, number];
  figure: Figure; // internal communication
  symbol: string; // map
  symbolSize: number;
  itemStyle: { color: string; opacity: number };
  uavId: number | undefined;
  silent: boolean;
  z: number;
  tooltip: { show: boolean };
}

@Component({
  selector: 'app-scatter',
  standalone: true,
  imports: [CommonModule,
    FormsModule,
    NgxEchartsDirective,
    ClickOutsideDirective,
    AddDialogComponent],
  templateUrl: './scatter.component.html',
  styleUrls: ['./scatter.component.css'],
  providers: [provideEchartsCore({ echarts })]
})
export class ScatterComponent implements OnChanges {
  @Input() width = '100%';
  @Input() height = '100%';
  @Input() xMin = 0;
  @Input() xMax = 100;
  @Input() yMin = 0;
  @Input() yMax = 60;
  @Input() defaultFigure: Figure = Figure.Target;
  @Input() defaultSymbol: string = figureSymbol[Figure.Target];
  @Input() initialData: ScatterItem[] = [];
  @Input() activeUav: UAV | undefined;

  @Output() mapPointsUpdated = new EventEmitter<ScatterItem[]>();

  chart?: ECharts;
  data: ScatterItem[] = [];
  lines: ChartLine[] = [];

  naNZonesPoints: number[] = [];

  cachedData: ScatterItem[] = [];
  cachedSeries: any[] = [];

  tempUavs: UAV[] = [];

  isPopUpOpen: boolean = false;
  selected = { seriesIndex: -1, dataIndex: -1 };
  oneKmInPx: number = 21;

  @Input() hideNotIncludedObjects: boolean = false;
  @Input() uavsToShowResultsFor: UAV[] = [];

  options: EChartsOption = {
    animation: false,
    grid: { left: 0, right: 0, top: 0, bottom: 0,
            containLabel: true
          },
    xAxis: { min: this.xMin, max: this.xMax,
            type: 'value',
            splitLine: { show: true, lineStyle: { color: 'rgba(200, 200, 200, 1)', opacity: 1.0 } },
            interval: (this.xMax - this.xMin) / 50.0,
            scale: true,
            axisLabel: {
              formatter: (value: any, index: number) => {
                return index % (this.xMax / 20) === 0 ? value : '';
              }
            }, silent: true },
    yAxis: { min: this.yMin, max: this.yMax,
            type: 'value',
            splitLine: { show: true, lineStyle: { color: 'rgba(200, 200, 200, 1)', opacity: 1.0 } },
            interval: (this.yMax - this.yMin) / 30.0,
            scale: true,
            axisLabel: {
              formatter: (value: any, index: number) => {
                return index % (this.yMax / 10) === 0 ? value : '';
              }
            }, silent: true },
    tooltip: {
      trigger: 'item',
      formatter: (p: any) => this.getTooltipText(p),
      textStyle: {
        color: '#505252',
        fontFamily: 'Moderustic',
        fontSize: 14,
        fontWeight: 'normal',
        lineHeight: 12
      }
    },
    series: [
    {
      type: 'scatter',
      data: [],
      symbolSize: DEFAULT_SYMBOL_SIZE,
      emphasis: { focus: 'self' }
    },
    /*{
      type: 'custom',
      renderItem: (params: any, api: any) => {
        const points = [
          api.coord([0, 0]),
          api.coord([100, 0]),
          api.coord([100, 60]),
          api.coord([0, 60])
        ];

        return {
          type: 'polygon',
          shape: {
            points
          },
          style: {
            fill: 'rgba(255, 255, 255, 0.8)'
          },
          silent: true,
          tooltip: { show: false },
          animation: false,
          z: 0
        };
      },
      data: [0] // required placeholder
    }*/],
    dataZoom: [
      {
        type: 'inside',
        xAxisIndex: 0,
        zoomOnMouseWheel: true,
        moveOnMouseMove: true
      },
      {
        type: 'inside',
        yAxisIndex: 0,
        zoomOnMouseWheel: true,
        moveOnMouseMove: true
      }
    ]
  };

  constructor(public dialog: MatDialog) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['hideNotIncludedObjects']) {
      if (this.hideNotIncludedObjects)
      {
        this.data = this.data.filter(x => !this.naNZonesPoints.some(y => y === x.id));
      }
      else {
        this.data = this.cachedData;
      }

      this.updateSeriesData();
    }

     if (changes['uavsToShowResultsFor']) {
      const currentSeries = (this.chart?.getOption()['series'] as any[])?.map(s => ({ ...s }));
      if (this.uavsToShowResultsFor.length !== this.tempUavs.length)
      {
        const series = this.cachedSeries.filter(x =>
                  x.type !== 'line' || x.type === 'line' && this.uavsToShowResultsFor.some(u => u.id === x.uavId));
        console.log('uavsToShowResultsFor1', series)

         this.chart?.setOption({
          series: series
        },
          { replaceMerge: ['series'] }
        );

        /*this.chart?.setOption({
            xAxis: { min: this.xMin, max: this.xMax },
            yAxis: { min: this.yMin, max: this.yMax },
            series: series
          }, { notMerge: true });*/
        }
      else {
        const series = this.cachedSeries;
        console.log('uavsToShowResultsFor2', series)

        this.chart?.setOption({
          series: this.cachedSeries
        },
          { replaceMerge: ['series'] });

        /*this.chart?.setOption({
            xAxis: { min: this.xMin, max: this.xMax },
            yAxis: { min: this.yMin, max: this.yMax },
            series: series
          }, { notMerge: true });
        }*/
    }}

    if (changes['activeUav']) {
      if (this.activeUav == undefined)
      {
        this.naNZonesPoints = (this.chart?.getOption()['series'] as any[])?.map(s => ({ ...s })).filter(x =>
                  x.name === 'circle-marker' && Number.isNaN(x.symbolSize)).map(x => x.pointId);
      }

      const data = this.data.map(point => {
        console.log(this.activeUav)
          if (point.uavId == 0 || this.activeUav == undefined || point.uavId == this.activeUav?.id) {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 1.0 } }; // focused
          } else {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 0.2 } }; // default
          }
        });

        this.chart?.setOption({
          series: [{ data }]
        });

        const series = (this.chart?.getOption()['series'] as any[])?.map(s => ({ ...s })).map(x =>
          x.name === 'circle-marker' ? { ...x, symbolSize:  this.oneKmInPx * this.activeUav!.maxRecognitionDistance } : { ...x });

        console.log(series)
        this.chart?.setOption({
          xAxis: { min: this.xMin, max: this.xMax },
          yAxis: { min: this.yMin, max: this.yMax },
          series: series
        }, { notMerge: false });
        }
  }

  onChartInit(ec: any): void {
    this.chart = ec;
    ec.setOption(this.options, { notMerge: false });

    this.chart!.on('click', (params) => {
      if (params.seriesType === 'scatter') {
        const data = this.data.map((point, i) => {
          if (i === params.dataIndex) {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 1.0 } }; // focused
          } else {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 0.2 } }; // default
          }
        });

        this.chart!.setOption({
          series: [{ data }]
        });
      }
    });
  }

  openExistingItemPopUp(event: any): void {
    event.event.event.stopImmediatePropagation();

     // clear previous highlights in that series (or across chart)
    this.chart!.dispatchAction({ type: 'downplay' });

    // highlight the target (uses series.emphasis style)
    this.chart!.dispatchAction({
      type: 'highlight',
      seriesIndex: event.seriesIndex,
      dataIndex: event.dataIndex
    });

    // optionally bring it to front
    this.chart!.dispatchAction({
      type: 'focusNodeAdjacency', // not needed for scatter, but harmless in some charts
     seriesIndex: event.seriesIndex,
      dataIndex: event.dataIndex
    });

    // store selection
    //this.selected = { seriesIndex: event.seriesIndex, event.dataIndex };

    const item = this.data.find(x => x.id === event.data.id);
    this.openFigurePopUp(event.event.event, item!);
  }

  openDefaultItemPopUp(event: any): void {
    if (this.activeUav == undefined)
      return;

    const ptPixel: [number, number] = [event.offsetX, event.offsetY];
    const [xPr, yPr] = this.chart!.convertFromPixel({ seriesIndex: 0 }, ptPixel) as [number, number];
    const [x, y] = [Math.round(xPr), Math.round(yPr)];

    const item: ScatterItem = {
      id: Date.now(),
      value: [x, y],
      figure: this.defaultFigure,
      symbol: this.defaultSymbol,
      symbolSize: DEFAULT_SYMBOL_SIZE,
      itemStyle: figureStyle[this.defaultFigure],
      uavId: 0,
      z: 5,
      silent: false,
      tooltip: { show: true }
    };

    this.data.push(item);

    this.addPointRadiusZone(item);

    this.updateSeriesData();

    this.openFigurePopUp(event, item);
  }

  openFigurePopUp(event: any, point: ScatterItem): void {
    this.isPopUpOpen = true;

    let position: DialogPosition = {
      left: event.clientX + 'px',
      top: event.clientY + 'px'
    };

    this.dialog.closeAll();

    const data = this.data.map((point, i) => {
         if (point.uavId == 0 || point.uavId == this.activeUav?.id) {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 1.0 } }; // focused
          } else {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 0.2 } }; // default
          }
      });

      this.chart!.setOption({
        series: [{ data }]
      });

    const dialogRef = this.dialog.open(AddDialogComponent, {
      width: '180px',
      height: '150px',
      position: position,
      hasBackdrop: false,
      panelClass: 'no-shadow-dialog',
      data: {
        id: point.id,
        figure: point.figure,
        x: point.value[0],
        y: point.value[1],
        options: this.activeUav == undefined ? [Figure.Target] : [Figure.Service, Figure.Target],
        allPoints: this.data
      } as AddDialogData
    });

    dialogRef.afterClosed().subscribe(_ => {
      this.isPopUpOpen = false;

      const data = this.data.map((point, i) => {
         if (point.uavId == 0 || point.uavId == this.activeUav?.id) {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 1.0 } }; // focused
          } else {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 0.2 } }; // default
          }
      });

      this.chart!.setOption({
        series: [{ data }]
      });
    });

    const untilClose$ = dialogRef.afterClosed();

    const update$ = dialogRef.componentInstance.pointChange$;
    update$
    .pipe(
      debounceTime(300),
      takeUntil(untilClose$)
    ).subscribe(patch => {
      const point = {
        id: patch.id,
        value: [patch.x, patch.y],
        figure: patch.figure
      } as ScatterItem;
      this.updatePoint(point.id, point);
    });

    const delete$ = dialogRef.componentInstance.pointDelete$;
    delete$.pipe(takeUntil(untilClose$)).subscribe(id => {
      console.log(id);
      const point: ScatterItem = this.data.find(x => x.id == id)!;
      this.data = this.data.filter(x => x.id != id);
      this.updateSeriesData();

      this.deletePointRadiusZone(point);
    });
  }

  addUavStartAndFinish(uav: UAV): void {
    const reservedX: number[] = this.data.map(x => x.value[0]);
    const reservedY: number[] = this.data.map(x => x.value[0]);

    const start: ScatterItem = {
      id: Date.now(),
      value: [this.getRandomNumber(this.xMin, this.xMax, reservedX),
              this.getRandomNumber(this.yMin, this.yMax, reservedY)
      ],
      figure: Figure.Start,
      symbol: figureSymbol[Figure.Start],
      symbolSize: DEFAULT_SYMBOL_SIZE,
      itemStyle: figureStyle[Figure.Start],
      uavId: uav.id,
      z: 5,
      silent: false,
      tooltip: { show: true }
    };

    this.data.push(start);

    const finish: ScatterItem = {
      id: Date.now() + 1,
      value: [this.getRandomNumber(this.xMin, this.xMax, reservedX),
              this.getRandomNumber(this.yMin, this.yMax, reservedY)
      ],
      figure: Figure.Finish,
      symbol: figureSymbol[Figure.Finish],
      symbolSize: DEFAULT_SYMBOL_SIZE,
      itemStyle: figureStyle[Figure.Finish],
      uavId: uav.id,
      z: 5,
      silent: false,
      tooltip: { show: true }
    };

    this.data.push(finish);

    this.updateSeriesData();

    this.tempUavs.push(uav);
  }

  deleteUavStartAndFinish(uavId: number): void {
    this.data = this.data.filter(x => x.uavId !== uavId);

    this.updateSeriesData();
  }

  clear$(): Observable<void> {
    this.data = [];
    this.updateSeriesData();
    const series = (this.chart!.getOption()['series'] as any[]).map((s: any) => ({
      ...s,
      itemStyle: {
        ...(s.itemStyle || {}),
        opacity: 0
      },
      lineStyle: {
        ...(s.lineStyle || {}),
        opacity: 0
      }
    }));
    console.log('clear', series);
    this.chart!.setOption({ series });

   return of(void 0);
  }

  private updateSeriesData(): void {
    this.chart?.setOption({
      xAxis: { min: this.xMin, max: this.xMax },
      yAxis: { min: this.yMin, max: this.yMax },
      series: [
        {
          data: this.data.map(d => ({ ...d }))
        }
      ]
    }, { notMerge: false });

    console.log(this.data);

    if (!this.chart) {
      (this.options.series as any)[0].data = this.data;
    }

    this.mapPointsUpdated.emit(this.data);
  }

  private updatePoint(id: number, patch: Partial<ScatterItem>): void {
    console.log('updatePoint')
    patch.itemStyle = figureStyle[patch.figure!];
    patch.symbol = figureSymbol[patch.figure!];

    const findPoint: ScatterItem = this.data.find(x => x.id === id)!;

    if (patch.figure === Figure.Service) {
      patch.uavId = this.activeUav?.id;
    }

    const oldPoint: ScatterItem = { ...findPoint } as ScatterItem;
    const readyPoint: ScatterItem = { ...findPoint, ...patch };

    this.data = this.data.map(p => p.id === id ? readyPoint : p);

    this.updateSeriesData();

    //const series = (this.chart!.getOption()['series'] as any[]).map(s => ({ ...s }));

    const coordinatesAreChanged = findPoint.value[0] !== readyPoint.value[0] || findPoint.value[1] !== readyPoint.value[1]
    console.log('coordinatesAreChanged', coordinatesAreChanged)

    //console.log('series', series);
    //const findPointZone = series.find(x => x.pointId === id && x.name === 'circle-marker');

    console.log(patch.figure)
    //console.log('findPointZone', findPointZone)
    /*if (patch.figure === Figure.Target && findPointZone == null) {
      console.log('add')
      this.addPointRadiusZone(readyPoint);
    } else */ if (findPoint.figure === Figure.Target && patch.figure !== Figure.Service /*&& coordinatesAreChanged*/) {
       console.log('coordinatesAreChanged')
       this.deletePointRadiusZone(readyPoint);
        this.addPointRadiusZone(readyPoint);
       //this.debouncedUpdatePointRadiusZone(oldPoint, readyPoint);
    } else {
       console.log('delete')
        this.deletePointRadiusZone(readyPoint);
    }

    const data = this.data.map((point, i) => {
         if (point.uavId == 0 || point.uavId == this.activeUav?.id) {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 1.0 } }; // focused
          } else {
            return { ...point, itemStyle: { ...point.itemStyle, opacity: 0.2 } }; // default
          }
      });

      this.chart!.setOption({
        series: [{ data }]
      });

    /*console.log(series)*/
  }

  private async addPointRadiusZone(point: ScatterItem, wait: number = 0) {
    let series = (this.chart?.getOption()['series'] as any[]).map(s => ({ ...s }));

    console.log('addPointRadiusZone');

    series = series.filter(x => x.pointId != point.id)
    /*if (!series.some(x => x.name === 'circle-marker'))
    {*/
      console.log(this.activeUav!.maxRecognitionDistance)
      series.push({
          type: 'scatter',
          name: 'circle-marker',
          data: [[point.value[0], point.value[1]]],
          pointId: point.id,
          symbol: 'circle',
          symbolSize: this.oneKmInPx * this.activeUav!.maxRecognitionDistance,
          itemStyle: { ...figureStyle[Figure.Target], opacity: 0.6 },
          z: 2,
          silent: true,
          tooltip: { show: false },
          animation: false,
          id: 'circle-zone-' + point.id
        });

         console.log(series);
    /*}
    else {
      const markerSeries = series.find(x => x.name === 'circle-marker')!;
      markerSeries.data.push([point.value[0], point.value[1]]);
    }*/

    this.chart?.setOption({
      xAxis: { min: this.xMin, max: this.xMax },
      yAxis: { min: this.yMin, max: this.yMax },
      series: series
    }, { notMerge: false });
  }

  debouncedAddPointRadiusZone = this.debounce((coords: ScatterItem) => {
        if (!this.chart) return;
        this.addPointRadiusZone(coords);
    }, 2000);

  private deletePointRadiusZone(point: ScatterItem): void {
    console.log('toDelete', point.id)
    const newSeries = (this.chart!.getOption()['series'] as any[]).map(s => ({ ...s }))
    .filter(x => x. pointId !== point.id);
    //const markerSeries = series.find(x => x.name === 'circle-marker')!;
    //console.log(markerSeries.data)
    console.log(point.value)
    //markerSeries.data = (markerSeries.data as number[][]).filter(x => x[0] !== point.value[0] && x[1] !== point.value[1]);
    console.log('newSeries', newSeries)
    /*console.log('seriesBefore', series)
    console.log(point.value)
    const newSeries = series.filter(x => x.name != 'circle-marker' || (x.data[0] != point.value[0] && x.data[1] != point.value[1]));
    console.log('seriesAfter', newSeries)*/
    const currentOption = this.chart?.getOption();
     this.chart?.setOption({
      ...currentOption,
      series: newSeries
    }, { notMerge: true });
  }

   debouncedDeletePointRadiusZone = this.debounce((coords: ScatterItem) => {
        if (!this.chart) return;
        this.deletePointRadiusZone(coords);
    }, 500);

    debouncedUpdatePointRadiusZone = this.debounce((oldCoords: ScatterItem, newCoords: ScatterItem) => {
        if (!this.chart) return;
        console.log('oldCoords', oldCoords)
        console.log('newCoords', newCoords)
        this.deletePointRadiusZone(oldCoords);
        this.addPointRadiusZone(newCoords);
    }, 1000);

  buildRoutesOnMap(lines: ChartLine[]): void {
    this.lines = lines;

    console.log('scatterbuildRoutesOnMap')
    let series = (this.chart?.getOption()['series'] as any[]).map(s => ({ ...s }));

    this.cachedData = this.data.map(x => ({ ...x }));
    this.cachedSeries = series;

    console.log(lines);
    series.filter(x => x.name === 'circle-marker').forEach(zone => {
      console.log('zone', zone);
      console.log('lines.data', lines.map(x => x.mapInitialData))
      const line = lines.find(x => x.mapInitialData.some(d =>
        d[0] == zone.data[0][0] && d[1] == zone.data[0][1]
      ));
      console.log(line);
      zone.symbolSize = this.oneKmInPx * line?.uav.maxRecognitionDistance!
    });

    lines.forEach(line => {
      series.push({
        name: line.name,
        type: 'line',
        data: line.data,
        uavId: line.uav.id,
        lineStyle: {
          color: line.color.toHexString(),
          width: 3
        },
        itemStyle: {
          color: line.color.toHexString(),
        },
        emphasis: {
          lineStyle: { color: '#505252', width: 4 },
        },
        tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          console.log(params)
          if (!(params[0].seriesId as string).includes('Тип'))
            return;

          return params[0].seriesId as string;
        }
      },
      });


      let interpolations: [number, number][] = [];

      for (let i = 0; i < line.data.length - 1; i++) {
        const segmentPoints = this.interpolatePoints(line.data[i], line.data[i + 1], 1);
        // avoid duplicating the joint point
        //if (i > 0) segmentPoints.shift();
        interpolations.push(...segmentPoints);
      }

      series.push({
        name: line.name,
        type: 'line',
        data: interpolations,
        lineStyle: {
          color: line.color.toHexString(),
          width: 3
        },
        symbol: 'circle',
        symbolSize: 2.6,
        itemStyle: {
          color: line.color.toHexString(),
          width: 0.001,
          borderColor: line.color.toHexString(),
          borderWidth: 0.001,
          fillColor: line.color.toHexString(),
          opacity: 0.1
        },
        uavId: line.uav.id,
        emphasis: {
          lineStyle: { color: '#505252', width: 4 }
        },
        /*tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          console.log(params)
          if (!(params[0].seriesId as string).includes('Тип'))
            return;

          return params[0].seriesId as string;
        }
      },*/
      });

      for (let index = 0; index < line.data.length; index++) {
        const displayCoordinates = line.data[index];
        const mapCoordinates = line.mapInitialData[index];

        if (displayCoordinates != mapCoordinates)
        {
           series.push({
            name: line.name + '--1',
            type: 'line',
            data: [displayCoordinates, mapCoordinates],
            lineStyle: {
              color: line.color.toHexString(),
              width: 2,
              type: 'dashed'
            },
            uavId: line.uav.id,
            symbol: 'circle',
            symbolSize: 2.6,
            itemStyle: {
              color: line.color.toHexString(),
              width: 0.001,
              borderColor: line.color.toHexString(),
              borderWidth: 0.001,
              fillColor: line.color.toHexString(),
              opacity: 0.1
            }
          });
        }
      }
    });

    this.naNZonesPoints = series.filter(x =>
                  x.name === 'circle-marker' && Number.isNaN(x.symbolSize)).map(x => x.pointId);

    series = series.map(x => { if (x.type !== 'scatter' || x.name !== undefined)
      {
        return x;
      }
      else
      {
        let scattersArray = x.data as ScatterItem[];
        const resultScatters = scattersArray.map(scatter => {
            console.log(this.naNZonesPoints)
            console.log(scatter.id)
              if (this.naNZonesPoints.some(x => x === scatter.id))
              {
                console.log('YES')
                return { ...scatter, itemStyle: { ...scatter.itemStyle, color: "#000000" }}
              }
              else {
                return { ...scatter };
              }
            });

            console.log("NEWScatterArray", resultScatters)
        return { ...x, data: resultScatters };
        }});

        console.log("NEW", series)
    this.chart?.setOption({
      xAxis: { min: this.xMin, max: this.xMax },
      yAxis: { min: this.yMin, max: this.yMax },
      series: series
    }, { notMerge: false });
  }

  private getRandomNumber(from: number, to: number, excluded: number[]): number {
    const allowedNumbers = Array.from({ length: to - from }, (_, index) => index + from)
      .filter(number => !excluded.includes(number));

    return allowedNumbers[Math.floor(Math.random() * allowedNumbers.length)]
  }

  private debounce<T extends (...args: any[]) => void>(func: T, wait: number) {
    let timeout: ReturnType<typeof setTimeout> | null = null;

    return (...args: Parameters<T>) => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
  }

  private getTooltipText(p: any): string {
    console.log(p)
    if (p.seriesType === 'line') {
        return `${p.seriesName}`;
      }

    return (p.data as ScatterItem).uavId == 0 || (p.data as ScatterItem).uavId == undefined ?
        `${figureName[(p.data as ScatterItem).figure] ?? 'Ціль' } (${p.value[0]}, ${p.value[1]})` :
        `${figureName[(p.data as ScatterItem).figure!]} для ${this.tempUavs.find(x => x.id === (p.data as ScatterItem).uavId)?.name} (${p.value[0]}, ${p.value[1]})`;
  }

  private interpolatePoints (
  p1: [number, number],
  p2: [number, number],
  step = 0.5
  ): [number, number][] {
    const [x1, y1] = p1;
    const [x2, y2] = p2;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.max(1, Math.floor(distance / step));

    const result: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      result.push([x1 + t * dx, y1 + t * dy]);
    }
    return result;
  }
}
