import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.prod';
import { AntColonyUavSettings } from '../models/http-inputs/uav-settings';
import { RouteOutput } from '../models/http-outputs/routes';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class RouteBuilderService {

  constructor(private http: HttpClient) {}

  buildAntColonyUavRoutes(settings: AntColonyUavSettings): Observable<RouteOutput[]>{
    return this.http.post<RouteOutput[]>(environment.urlPrefix + environment.antColonyUav, settings);
  }
}
