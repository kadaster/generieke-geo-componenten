import type { MockedObject } from "vitest";
import OlMap from "ol/Map";
import MapEvent from "ol/MapEvent";
import { ObjectEvent } from "ol/Object";
import View from "ol/View";
import { CoreDrawService } from "../drawing/service/core-draw.service";
import { CoreSelectionService } from "../service/select/core-selection.service";

import { GgcMapComponent } from "./ggc-map.component";
import { CoreLoadingService } from "./service/core-loading.service";
import { CoreMapEventsService } from "./service/core-map-events.service";
import { CoreMapService } from "./service/core-map.service";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { of } from "rxjs";
import {
  DEFAULT_MAPINDEX,
  MapComponentEventTypes,
  MapViewState
} from "@kadaster/ggc-models";
import { MapComponentEvent } from "@kadaster/ggc-models";

describe("MapComponent(no-testbed), processEvent", () => {
  let mapComponent: GgcMapComponent;
  let fixture: ComponentFixture<GgcMapComponent>;
  let coreMapServiceSpy: MockedObject<CoreMapService>;
  let coreDrawServiceSpy: MockedObject<CoreDrawService>;
  let coreLoadingServiceSpy: MockedObject<CoreLoadingService>;
  let mapEventsServiceSpy: MockedObject<CoreMapEventsService>;
  let coreSelectionServiceSpy: MockedObject<CoreSelectionService>;
  const mapEventOne: ObjectEvent = {
    type: "change:resolution",
    map: {} as OlMap
  } as unknown as ObjectEvent;

  const mapEventTwo: ObjectEvent = {
    type: "change:resolution",
    map: {} as OlMap
  } as unknown as ObjectEvent;

  beforeEach(() => {
    coreMapServiceSpy = {
      getMap: vi.fn(),
      getLayerChangedObservable: vi.fn().mockReturnValue(of()),
      destroyMap: vi.fn()
    } as MockedObject<CoreMapService>;

    coreDrawServiceSpy = {
      addFeatureToLayer: vi.fn(),
      deleteLayers: vi.fn()
    } as MockedObject<CoreDrawService>;

    coreLoadingServiceSpy = {
      addMapLoaders: vi.fn(),
      destroyLoadersForMap: vi.fn()
    } as MockedObject<CoreLoadingService>;

    mapEventsServiceSpy = {
      emitSingleclickEventForMap: vi.fn(),
      emitZoomendEventForMap: vi.fn(),
      emitMoveendEventForMap: vi.fn(),
      destroyEventsForMap: vi.fn()
    } as MockedObject<CoreMapEventsService>;

    coreSelectionServiceSpy = {
      handleSingleclickEventForMap: vi.fn(),
      destroySelectionsForMap: vi.fn()
    } as unknown as MockedObject<CoreSelectionService>;

    TestBed.configureTestingModule({
      providers: [
        { provide: CoreMapService, useValue: coreMapServiceSpy },
        { provide: CoreDrawService, useValue: coreDrawServiceSpy },
        { provide: CoreLoadingService, useValue: coreLoadingServiceSpy },
        { provide: CoreMapEventsService, useValue: mapEventsServiceSpy },
        { provide: CoreSelectionService, useValue: coreSelectionServiceSpy },
        provideZonelessChangeDetection()
      ]
    });
    fixture = TestBed.createComponent(GgcMapComponent);
    mapComponent = fixture.componentInstance;
  });

  it("should not receive an event when a resolution:change event is processed", () => {
    mapComponent.processEvent(mapEventOne);

    expect(mapComponent["lastChangeResolutionEvent"]).toBe(mapEventOne);
  });

  it("should not receive an event when 2 resolution:change event are processed", () => {
    const mapEventThree: ObjectEvent = {
      type: "change:resolution",
      map: {} as OlMap
    } as unknown as ObjectEvent;

    mapComponent.processEvent(mapEventOne);
    mapComponent.processEvent(mapEventThree);

    expect(mapComponent["lastChangeResolutionEvent"]).toBe(mapEventThree);
  });

  it('should receive an event when "resolution:change" and "moveeend" event are processed', () => {
    vi.spyOn(mapComponent, "getLocationFromMapEvent").mockReturnValue(
      {} as MapViewState
    );
    const events: MapComponentEvent[] = [];

    const moveEndEvent: MapEvent = {
      type: "moveend",
      map: {} as OlMap
    } as MapEvent;
    mapComponent.events.subscribe((result: MapComponentEvent) => {
      events.push(result);
    });

    mapComponent.processEvent(mapEventOne);
    mapComponent.processEvent(mapEventTwo);
    mapComponent.processEvent(moveEndEvent);

    expect(mapComponent["lastChangeResolutionEvent"]).toBeUndefined();
    expect(events.length).toBe(2);
    expect(events[0].message).toEqual(
      "Het zoomen is beeindigd, dit event bevat X en Y en zoomlevel."
    );
    expect(events[0].type).toBe(MapComponentEventTypes.ZOOMENDLOCATION);
    expect(events[0].mapIndex).toEqual(DEFAULT_MAPINDEX);
    expect(events[1].type).toBe(MapComponentEventTypes.ZOOMEND);
    expect(events[1].mapIndex).toEqual(DEFAULT_MAPINDEX);
    expect(events[1].message).toEqual(
      "Het zoomen is beeindigd, dit is het laatste ol.MapEvent."
    );
    expect(events[1].value as MapEvent).toBe(moveEndEvent);
    expect(events[1].value).toBeDefined();
    expect(
      mapEventsServiceSpy.emitSingleclickEventForMap
    ).not.toHaveBeenCalled();
    expect(mapEventsServiceSpy.emitZoomendEventForMap).toHaveBeenCalled();
    expect(mapEventsServiceSpy.emitMoveendEventForMap).not.toHaveBeenCalled();
  });

  it('should receive a moveEnd event when "moveend" occurs without a resolution change', () => {
    const mapViewState = {} as MapViewState;
    vi.spyOn(mapComponent, "getLocationFromMapEvent").mockReturnValue(
      mapViewState
    );
    const events: MapComponentEvent[] = [];
    const moveEndEvent: MapEvent = {
      type: "moveend",
      map: {} as OlMap
    } as MapEvent;
    mapComponent.events.subscribe((result: MapComponentEvent) => {
      events.push(result);
    });

    mapComponent.processEvent(moveEndEvent);

    expect(events).toHaveLength(2);
    expect(events[0].type).toBe(MapComponentEventTypes.ZOOMENDLOCATION);
    expect(events[1].type).toBe(MapComponentEventTypes.MOVEEND);
    expect(events[1].mapIndex).toBe(DEFAULT_MAPINDEX);
    expect(events[1].value).toBe(mapViewState);
    expect(mapEventsServiceSpy.emitZoomendEventForMap).not.toHaveBeenCalled();
    expect(mapEventsServiceSpy.emitMoveendEventForMap).toHaveBeenCalledWith(
      moveEndEvent,
      DEFAULT_MAPINDEX
    );
  });

  it("getLocationFromMapEvent, should return a MapViewState object", () => {
    const moveEndEvent: MapEvent = {
      type: "moveend",
      map: {
        getView() {
          return {
            getCenter() {
              return [1, 2];
            },
            getZoom() {
              return 3;
            }
          } as View;
        }
      } as OlMap
    } as MapEvent;

    const mapViewState = mapComponent.getLocationFromMapEvent(moveEndEvent);

    expect(mapViewState).toBeDefined();
    expect(mapViewState.zoom).toBe(3);
    expect(mapViewState.center[0]).toBe(1);
    expect(mapViewState.center[1]).toBe(2);
  });

  it('should receive an event when "singleclick" event is given', () => {
    const singleClick = {
      type: "singleclick",
      map: {} as OlMap
    } as MapEvent;

    mapComponent.events.subscribe((result: MapComponentEvent) => {
      expect(result.type).toBe(MapComponentEventTypes.SINGLECLICK);
      expect(result.mapIndex).toBe(DEFAULT_MAPINDEX);
      expect(result.message).toEqual("Er is een singleClick gegenereerd.");
      expect(result.value as MapEvent).toBe(singleClick);
    });

    mapComponent.processEvent(mapEventOne);
    mapComponent.processEvent(mapEventTwo);
    mapComponent.processEvent(singleClick);

    expect(mapComponent["lastChangeResolutionEvent"]).toBe(mapEventTwo);
    expect(mapEventsServiceSpy.emitSingleclickEventForMap).toHaveBeenCalled();
    expect(mapEventsServiceSpy.emitZoomendEventForMap).not.toHaveBeenCalled();
  });
});
