import { inject, Service } from "@angular/core";
import MapBrowserEvent from "ol/MapBrowserEvent";
import MapEvent from "ol/MapEvent";
import { Observable, ReplaySubject, Subject } from "rxjs";
import { ObservableMapWrapper } from "@kadaster/ggc-models";
import { CoreLoadingService } from "./core-loading.service";

@Service()
export class CoreMapEventsService {
  private coreLoadingServiceService = inject(CoreLoadingService);

  private singleclickMap = new ObservableMapWrapper<string, MapBrowserEvent>(
    () => new Subject<MapBrowserEvent>()
  );

  // ReplaySubject for zoomend, because it doesn't have an initial value and emits the last value on subscribing
  private zoomendMap = new ObservableMapWrapper<string, MapEvent>(
    () => new ReplaySubject<MapEvent>(1)
  );

  private moveendMap = new ObservableMapWrapper<string, MapEvent>(
    () => new ReplaySubject<MapEvent>(1)
  );

  destroyEventsForMap(mapIndex: string): void {
    this.destroySingleclickForMap(mapIndex);
    this.destroyZoomendForMap(mapIndex);
    this.destroyMoveendForMap(mapIndex);
  }

  // should only be called from map.component.ts
  emitSingleclickEventForMap(evt: MapBrowserEvent, mapIndex: string): void {
    this.singleclickMap.getOrCreateSubject(mapIndex).next(evt);
  }

  getSingleclickObservableForMap(
    mapIndex: string
  ): Observable<MapBrowserEvent> {
    return this.singleclickMap.getOrCreateObservable(mapIndex);
  }

  destroySingleclickForMap(mapIndex: string): void {
    this.singleclickMap.delete(mapIndex);
  }

  // should only be called from map.component.ts
  emitZoomendEventForMap(evt: MapEvent, mapIndex: string): void {
    this.zoomendMap.getOrCreateSubject(mapIndex).next(evt);
  }

  getZoomendObservableForMap(mapIndex: string): Observable<MapEvent> {
    return this.zoomendMap.getOrCreateObservable(mapIndex);
  }

  destroyZoomendForMap(mapIndex: string): void {
    this.zoomendMap.delete(mapIndex);
  }

  // should only be called from map.component.ts
  emitMoveendEventForMap(evt: MapEvent, mapIndex: string): void {
    this.moveendMap.getOrCreateSubject(mapIndex).next(evt);
  }

  getMoveendObservableForMap(mapIndex: string): Observable<MapEvent> {
    return this.moveendMap.getOrCreateObservable(mapIndex);
  }

  destroyMoveendForMap(mapIndex: string): void {
    this.moveendMap.delete(mapIndex);
  }

  getLoadingObservableForMap(mapIndex: string): Observable<boolean> {
    return this.coreLoadingServiceService.isLoading(mapIndex);
  }
}
