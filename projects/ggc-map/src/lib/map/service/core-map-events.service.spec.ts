import { TestBed } from "@angular/core/testing";
import MapBrowserEvent from "ol/MapBrowserEvent";
import MapEvent from "ol/MapEvent";
import { CoreMapEventsService } from "./core-map-events.service";
import { GgcMapEventsService } from "./ggc-map-events.service";
import { provideZonelessChangeDetection } from "@angular/core";

describe("MapEventsService", () => {
  let service: CoreMapEventsService;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CoreMapEventsService, provideZonelessChangeDetection()]
    });

    service = TestBed.inject(CoreMapEventsService);
  });

  describe("Singleclick", () => {
    it("getSingleclickObservableForMap should create subject and observable if not existing", () => {
      const mapIndex = "singleclick-map";

      // size of subject and observable map should be 0
      expect(service["singleclickMap"].size).toEqual(0);

      const observable = service.getSingleclickObservableForMap(mapIndex);

      // subject and observable should be created
      expect(observable).toBeDefined();
      expect(service["singleclickMap"].size).toBe(1);
      expect(service["singleclickMap"].get(mapIndex)).toBeDefined();
    });

    it("emitSingleclickEventForMap should create subject and observable and call next", () => {
      const mapIndex = "singleclick-map";

      // size of subject and observable map should be 0
      expect(service["singleclickMap"].size).toEqual(0);

      service.emitSingleclickEventForMap({} as MapBrowserEvent, mapIndex);

      // subject and observable should be created
      expect(service["singleclickMap"].size).toBe(1);
      expect(service["singleclickMap"].get(mapIndex)).toBeDefined();
    });

    it("emitSingleclickEventForMap should emit event", async () => {
      const mapIndex = "mapIndex";

      service.getSingleclickObservableForMap(mapIndex).subscribe((evt) => {
        expect(evt.type).toEqual("singleclickTest");
      });

      service.emitSingleclickEventForMap(
        { type: "singleclickTest" } as MapBrowserEvent,
        mapIndex
      );

      expect(service["singleclickMap"].get(mapIndex)).toBeDefined();
    });

    it("destroySingleclickForMap should destroy subject and observable", () => {
      const mapIndex = "mapGgc";

      // create subject and observable for mapIndex
      service.getSingleclickObservableForMap(mapIndex);

      expect(service["singleclickMap"].get(mapIndex)).toBeDefined();

      service.destroySingleclickForMap(mapIndex);

      expect(service["singleclickMap"].size).toBe(0);
    });
  });

  describe("Zoomend", () => {
    it("getZoomendObservableForMap should create subject and observable if not existing", () => {
      const mapIndex = "zoomend-map";

      // size of subject and observable map should be 0
      expect(service["zoomendMap"].size).toEqual(0);

      const observable = service.getZoomendObservableForMap(mapIndex);

      // subject and observable should be created
      expect(observable).toBeDefined();
      expect(service["zoomendMap"].size).toBe(1);
      expect(service["zoomendMap"].get(mapIndex)).toBeDefined();
    });

    it("emitZoomendEventForMap should create subject and observable and call next", () => {
      const mapIndex = "zoomend-map";

      // size of subject and observable map should be 0
      expect(service["zoomendMap"].size).toEqual(0);

      service.emitZoomendEventForMap({} as MapEvent, mapIndex);

      // subject and observable should be created
      expect(service["zoomendMap"].size).toBe(1);
      expect(service["zoomendMap"].get(mapIndex)).toBeDefined();
    });

    it("emitZoomendEventForMap should emit event", async () => {
      const mapIndex = "mapIndex";

      service.getZoomendObservableForMap(mapIndex).subscribe((evt) => {
        expect(evt.type).toEqual("zoomEndTest");
      });

      service.emitZoomendEventForMap(
        { type: "zoomEndTest" } as MapEvent,
        mapIndex
      );

      expect(service["zoomendMap"].get(mapIndex)).toBeDefined();
    });

    it("should replay the latest zoomend event to a late subscriber", () => {
      const mapIndex = "late-zoomend-map";
      const firstEvent = { type: "firstZoomEnd" } as MapEvent;
      const latestEvent = { type: "latestZoomEnd" } as MapEvent;
      service.emitZoomendEventForMap(firstEvent, mapIndex);
      service.emitZoomendEventForMap(latestEvent, mapIndex);
      const receivedEvents: MapEvent[] = [];

      const subscription = service
        .getZoomendObservableForMap(mapIndex)
        .subscribe((event) => receivedEvents.push(event));
      subscription.unsubscribe();

      expect(receivedEvents).toEqual([latestEvent]);
    });

    it("destroyZoomendForMap should destroy subject and observable", () => {
      const mapIndex = "mapGgc";

      // create subject and observable for mapIndex
      service.getZoomendObservableForMap(mapIndex);

      expect(service["zoomendMap"].get(mapIndex)).toBeDefined();

      service.destroyZoomendForMap(mapIndex);

      expect(service["zoomendMap"].size).toBe(0);
    });

    describe("Moveend", () => {
      it("should deliver move events only to subscribers of the matching map", () => {
        const event = { type: "moveend" } as MapEvent;
        const receivedEvents: MapEvent[] = [];
        const otherMapEvents: MapEvent[] = [];
        const subscription = service
          .getMoveendObservableForMap("map")
          .subscribe((mapEvent) => receivedEvents.push(mapEvent));
        const otherSubscription = service
          .getMoveendObservableForMap("other-map")
          .subscribe((mapEvent) => otherMapEvents.push(mapEvent));

        service.emitMoveendEventForMap(event, "map");

        expect(receivedEvents).toEqual([event]);
        expect(otherMapEvents).toEqual([]);
        subscription.unsubscribe();
        otherSubscription.unsubscribe();
      });

      it("should replay the latest move event through the public service", () => {
        const mapEventsService = TestBed.inject(GgcMapEventsService);
        const firstEvent = { type: "first" } as MapEvent;
        const latestEvent = { type: "moveend" } as MapEvent;
        service.emitMoveendEventForMap(firstEvent, "map");
        service.emitMoveendEventForMap(latestEvent, "map");
        const receivedEvents: MapEvent[] = [];
        const subscription = mapEventsService
          .getMoveendObservableForMap("map")
          .subscribe((mapEvent) => receivedEvents.push(mapEvent));

        expect(receivedEvents).toEqual([latestEvent]);
        subscription.unsubscribe();
      });

      it("should clear the move event when the map events are destroyed", () => {
        const event = { type: "moveend" } as MapEvent;
        service.emitMoveendEventForMap(event, "map");
        service.destroyEventsForMap("map");
        const receivedEvents: MapEvent[] = [];
        const subscription = service
          .getMoveendObservableForMap("map")
          .subscribe((mapEvent) => receivedEvents.push(mapEvent));

        expect(receivedEvents).toEqual([]);
        service.emitMoveendEventForMap(event, "map");
        expect(receivedEvents).toEqual([event]);
        subscription.unsubscribe();
      });
    });
  });
});
