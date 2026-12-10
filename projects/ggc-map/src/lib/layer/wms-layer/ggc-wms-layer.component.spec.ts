import type { MockedObject, MockInstance } from "vitest";
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr
} from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting
} from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { MapBrowserEvent } from "ol";
import { Coordinate } from "ol/coordinate";
import ImageLayer from "ol/layer/Image";
import TileLayer from "ol/layer/Tile";
import OlMap from "ol/Map";
import ImageSource from "ol/source/Image";
import ImageWMS from "ol/source/ImageWMS";
import { of } from "rxjs";
import { GgcCrsConfigService } from "../../core/service/ggc-crs-config.service";
import { CoreMapEventsService } from "../../map/service/core-map-events.service";
import { CoreMapService } from "../../map/service/core-map.service";
import { CoreSelectionService } from "../../service/select/core-selection.service";
import { CoreWmsWmtsCapabilitiesRequestService } from "../service/core-wms-wmts-capabilities-request.service";

import { GgcWmsLayerComponent } from "./ggc-wms-layer.component";
import {
  DEFAULT_MAPINDEX,
  MapComponentEvent,
  MapComponentEventTypes
} from "@kadaster/ggc-models";
import BaseLayer from "ol/layer/Base";

describe("WmsLayerComponent", () => {
  let component: GgcWmsLayerComponent;
  let fixture: ComponentFixture<GgcWmsLayerComponent>;
  let resultLayer: ImageLayer<ImageSource>;
  let coreMapService: CoreMapService;
  let coreSelectionService: CoreSelectionService;
  let capabilitiesService: MockedObject<CoreWmsWmtsCapabilitiesRequestService>;
  let mapEventsService: CoreMapEventsService;

  let httpTestingController: HttpTestingController;

  const coordinate: Coordinate = [45000, 55000];

  beforeEach(() => {
    const capSpy = {
      getCapabilitiesForUrl: vi
        .fn()
        .mockName("CapabilitiesService.getCapabilitiesForUrl"),
      getWmtsFeatureInfo: vi
        .fn()
        .mockName("CapabilitiesService.getWmtsFeatureInfo")
    };
    capSpy.getCapabilitiesForUrl.mockReturnValue(of({}));
    TestBed.configureTestingModule({
      imports: [GgcWmsLayerComponent],
      providers: [
        CoreMapService,
        GgcCrsConfigService,
        CoreMapEventsService,
        CoreSelectionService,
        { provide: CoreWmsWmtsCapabilitiesRequestService, useValue: capSpy },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(GgcWmsLayerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    coreMapService = TestBed.inject(CoreMapService);
    mapEventsService = TestBed.inject(CoreMapEventsService);
    coreSelectionService = TestBed.inject(CoreSelectionService);
    httpTestingController = TestBed.inject(HttpTestingController);
    capabilitiesService = TestBed.inject(
      CoreWmsWmtsCapabilitiesRequestService
    ) as MockedObject<CoreWmsWmtsCapabilitiesRequestService>;
    resolution = 1.54;
  });

  let resolution: number | undefined;
  const addLayerMock = {
    addLayer(layer) {
      resultLayer = layer as ImageLayer<ImageSource>;
    },
    removeLayer(_item) {
      return;
    },
    getView() {
      return {
        getResolution() {
          return resolution;
        },
        setResolution(res: number | undefined) {
          resolution = res;
        }
      };
    }
  } as OlMap;

  it("should be created", () => {
    expect(component).toBeTruthy();
  });

  it("when a layer is supplied, it should be used as a parameter", () => {
    const getMapSpy = vi
      .spyOn(coreMapService, "getMap")
      .mockReturnValue(addLayerMock);

    component.options.set({
      sourceOptions: {
        params: {
          layers: ["layer-een", "layer-twee"]
        }
      }
    });

    component.ngOnInit();
    expect(getMapSpy).toHaveBeenCalled();
    const source = resultLayer.getSource() as ImageWMS;
    expect(source.getParams().LAYERS[0]).toBe("layer-een");
    expect(source.getParams().LAYERS[1]).toBe("layer-twee");
  });

  it("should call capabilitiesService if getCapabilities is true", () => {
    component.options.set({
      url: "a.b/c",
      getCapabilities: true
    });

    component.ngOnInit();

    expect(capabilitiesService.getCapabilitiesForUrl).toHaveBeenCalledWith(
      "a.b/c",
      "WMS",
      false
    );
  });

  it("should call capabilitiesService with withCredentials if set in sourceOptions", () => {
    const url = "a.b/c";
    component.options.set({
      url,
      getCapabilities: true,
      sourceOptions: {
        crossOrigin: "withCredentials"
      }
    });

    component.ngOnInit();

    expect(capabilitiesService.getCapabilitiesForUrl).toHaveBeenCalledWith(
      url,
      "WMS",
      true
    );
  });

  it("should not call capabilitiesService if getCapabilities is false", () => {
    component.options.set({
      url: "a.b/c",
      getCapabilities: false
    });

    component.ngOnInit();

    expect(capabilitiesService.getCapabilitiesForUrl).not.toHaveBeenCalled();
  });

  it("when tiled is set to true, it should create a tileLayer", async () => {
    vi.spyOn(component["map"], "addLayer").mockImplementation(
      (layer: BaseLayer) => {
        expect(layer instanceof TileLayer).toEqual(true);
      }
    );
    component.options.set({
      tiled: true
    });
    component.ngOnInit();
  });

  it("when tiled is set to true, and gutter is supplied, it should be set as parameter", async () => {
    vi.spyOn(component["map"], "addLayer").mockImplementation(
      (layer: BaseLayer) => {
        expect(layer instanceof TileLayer).toEqual(true);
        expect(
          ((layer as any).getSource() as Record<string, any>).gutter_
        ).toEqual(42);
      }
    );
    component.options.set({
      tiled: true,
      sourceOptions: {
        gutter: 42
      }
    });
    component.ngOnInit();
  });

  it("should return a feature, when getFeatureInfo is called and the URL is produced", async () => {
    const event = { coordinate } as MapBrowserEvent;
    vi.spyOn(coreMapService, "getMap").mockReturnValue(addLayerMock);
    vi.spyOn(coreSelectionService, "handleFeatureInfoForLayer");
    setWMSKaartlaagVariables("wmsLayerName");

    component.options()!.maxFeaturesOnSingleclick = 17;
    component.ngOnInit();
    const wmsSpy = vi.spyOn(component["wmsSource"], "getFeatureInfoUrl");

    component.events.subscribe((result: MapComponentEvent) => {
      expect(result.type).toEqual(MapComponentEventTypes.WMSFEATUREINFO);
      expect(result.mapIndex).toBe(DEFAULT_MAPINDEX);
      expect(result.layerName).toBe("wmsLayerName");
      expect(result.value[0].getId()).toBe("annotatie.1815051");
      expect(result.value[0].getGeometry().getCoordinates()).toEqual([
        197782.397, 470543.292
      ]);
      expect(result.value[0].getProperties().tekst).toBe("2");
      expect(coreSelectionService.handleFeatureInfoForLayer).toHaveBeenCalled();
    });

    component.getFeatureInfo(event);

    const req = httpTestingController.expectOne((request) =>
      request.url.startsWith("test.url")
    );
    req.flush({
      type: "Feature",
      id: "annotatie.1815051",
      geometry: { type: "Point", coordinates: [197782.397, 470543.292] },
      geometry_name: "geom",
      properties: {
        classificatiecode: "X02",
        rotatiehoek: "21.807",
        tekst: "2"
      }
    });
    httpTestingController.verify();
    expect(
      vi.mocked(wmsSpy).mock.calls.length,
      "getFeatureInforUrl not called"
    ).toBe(1);
    expect(wmsSpy).toHaveBeenCalled();
    const lastCall = vi.mocked(wmsSpy).mock.lastCall!;
    expect(lastCall[0]).toBe(coordinate);
    expect(lastCall[1]).toBe(1.54);
    expect(lastCall[2]).toBe("EPSG:28992");
    expect(lastCall[3].INFO_FORMAT).toBe("application/json");
    expect(lastCall[3].QUERY_LAYERS).toEqual(["testQueryLayer"]);
    expect(lastCall[3].FEATURE_COUNT).toBe(17);
  });

  it("should not return features when the featureInfoUrl returns an error", async () => {
    const event = { coordinate } as MapBrowserEvent;
    vi.spyOn(coreMapService, "getMap").mockReturnValue(addLayerMock);
    vi.spyOn(coreSelectionService, "handleFeatureInfoForLayer");
    setWMSKaartlaagVariables("wmsLayerName");

    component.ngOnInit();
    const wmsSpy = vi.spyOn(component["wmsSource"], "getFeatureInfoUrl");

    component.events.subscribe((result: MapComponentEvent) => {
      expect(result.type).toEqual(MapComponentEventTypes.WMSFEATUREINFO);
      expect(result.mapIndex).toBe(DEFAULT_MAPINDEX);
      expect(result.layerName).toBe("wmsLayerName");
      expect(result.message).toBe(
        "Kon geen features ophalen van featureInfoUrl vanwege server geeft 503 terug"
      );
      expect(coreSelectionService.handleFeatureInfoForLayer).toHaveBeenCalled();
    });
    component.getFeatureInfo(event);

    const req = httpTestingController.expectOne((request) =>
      request.url.startsWith("test.url")
    );
    req.error(new ProgressEvent("error"), {
      statusText: "server geeft 503 terug"
    });
    httpTestingController.verify();
    expect(
      vi.mocked(wmsSpy).mock.calls.length,
      "getFeatureInforUrl not called"
    ).toBe(1);
    expect(vi.mocked(wmsSpy).mock.lastCall![0]).toBe(coordinate);
  });

  it("should not return features when the featureInfoUrl is not found", async () => {
    const event = { coordinate } as MapBrowserEvent;
    vi.spyOn(coreMapService, "getMap").mockReturnValue(addLayerMock);
    vi.spyOn(coreSelectionService, "handleFeatureInfoForLayer");
    setWMSKaartlaagVariables("wmsLayerName");

    component.ngOnInit();
    const wmsSpy = vi
      .spyOn(component["wmsSource"], "getFeatureInfoUrl")
      .mockReturnValue(undefined);

    component.events.subscribe((result: MapComponentEvent) => {
      expect(result.type).toEqual(MapComponentEventTypes.WMSFEATUREINFO);
      expect(result.mapIndex).toBe(DEFAULT_MAPINDEX);
      expect(result.layerName).toBe("wmsLayerName");
      expect(result.message).toBe("Geen featureInfoUrl gevonden");
      expect(coreSelectionService.handleFeatureInfoForLayer).toHaveBeenCalled();
    });
    component.getFeatureInfo(event);

    httpTestingController.expectNone("test.url");

    httpTestingController.verify();
    expect(
      vi.mocked(wmsSpy).mock.calls.length,
      "getFeatureInforUrl not called"
    ).toBe(1);
    expect(vi.mocked(wmsSpy).mock.lastCall![0]).toBe(coordinate);
  });

  it("should not return features when the viewResolution is not in layerResolutionRange", async () => {
    const event = { coordinate } as MapBrowserEvent;
    vi.spyOn(coreMapService, "getMap").mockReturnValue(addLayerMock);
    vi.spyOn(coreSelectionService, "handleFeatureInfoForLayer");
    setWMSKaartlaagVariables("wmsLayerName");
    addLayerMock.getView().setResolution(undefined);

    component.ngOnInit();

    component.events.subscribe((result: MapComponentEvent) => {
      expect(result.type).toEqual(MapComponentEventTypes.WMSFEATUREINFO);
      expect(result.mapIndex).toBe(DEFAULT_MAPINDEX);
      expect(result.layerName).toBe("wmsLayerName");
      expect(result.message).toBe(
        "Binnen deze resolutie zijn er geen features gevonden."
      );
      expect(coreSelectionService.handleFeatureInfoForLayer).toHaveBeenCalled();
    });
    component.getFeatureInfo(event);

    httpTestingController.expectNone("test.url");
  });

  it("should update the styles within the WMS Source and local source options within setStyles", () => {
    const wmsSpy = vi.spyOn(component["wmsSource"], "updateParams");

    component.setStyles(["styleNew1", "styleNew2"]);

    expect(component.options()!.sourceOptions?.params?.["STYLES"]).toEqual([
      "styleNew1",
      "styleNew2"
    ]);
    expect(vi.mocked(wmsSpy).mock.calls.length, "updateParams not called").toBe(
      1
    );
    expect(vi.mocked(wmsSpy).mock.lastCall![0]).toEqual({
      STYLES: ["styleNew1", "styleNew2"]
    });
  });

  it("should call setActiveStyle during ngOnInit when an initial activeStyle is configured", () => {
    vi.spyOn(coreMapService, "getMap").mockReturnValue(addLayerMock);
    const setActiveStyleSpy = vi
      .spyOn(component, "setActiveStyle")
      .mockImplementation(() => undefined);

    component.options.set({
      layerName: "wms-layer",
      activeStyle: "default-style",
      url: "https://example.com/wms"
    });

    component.ngOnInit();

    expect(setActiveStyleSpy).toHaveBeenCalledWith("default-style");
  });

  it("should persist activeStyle and delegate to setStyle for the configured layer", () => {
    const setStyleSpy = vi
      .spyOn(component, "setStyle")
      .mockImplementation(() => undefined);

    component.options.set({
      layerName: "wms-layer"
    });

    component.setActiveStyle("contrast-style");

    expect(component.options()?.activeStyle).toBe("contrast-style");
    expect(setStyleSpy).toHaveBeenCalledWith("contrast-style", "wms-layer");
  });

  describe("setStyle", () => {
    let wmsSpy: MockInstance;
    let localSourceUpdateSpy: MockInstance;

    beforeEach(() => {
      wmsSpy = vi.spyOn(component["wmsSource"], "updateParams");
      localSourceUpdateSpy = vi.spyOn(
        component as any,
        "updateLocalSourceOptionsFromWmsSource"
      );
    });

    it("should update the style for the correct layer and update the local source with multiple layers", () => {
      vi.spyOn(component["wmsSource"], "getParams").mockReturnValue({
        layers: ["layer1", "layer2"],
        STYLES: ["style1", "style2"]
      });

      component.setStyle("styleNew2", "layer2");

      expect(wmsSpy).toHaveBeenCalledTimes(1);

      expect(wmsSpy).toHaveBeenCalledWith({
        STYLES: ["style1", "styleNew2"]
      });
      expect(localSourceUpdateSpy).toHaveBeenCalledTimes(1);
    });

    it("should update the style for the correct layer and update the local source with multiple layers with no initial styles", () => {
      vi.spyOn(component["wmsSource"], "getParams").mockReturnValue({
        layers: ["layer1", "layer2"]
      });
      component.setStyle("styleNew2", "layer2");

      expect(wmsSpy).toHaveBeenCalledTimes(1);

      expect(wmsSpy).toHaveBeenCalledWith({
        STYLES: ["", "styleNew2"]
      });
      expect(localSourceUpdateSpy).toHaveBeenCalledTimes(1);
    });

    it("should update the style for a single layer with an initial style and update the local source", () => {
      vi.spyOn(component["wmsSource"], "getParams").mockReturnValue({
        layers: "layer1",
        STYLES: "style1"
      });
      component.setStyle("style1New", "layer1");

      expect(wmsSpy).toHaveBeenCalledTimes(1);

      expect(wmsSpy).toHaveBeenCalledWith({
        STYLES: "style1New"
      });
      expect(localSourceUpdateSpy).toHaveBeenCalledTimes(1);
    });

    it("should update the style for a single layer without an initial style and update the local source", () => {
      vi.spyOn(component["wmsSource"], "getParams").mockReturnValue({
        layers: "layer1"
      });

      component.setStyle("style1New", "layer1");

      expect(wmsSpy).toHaveBeenCalledTimes(1);

      expect(wmsSpy).toHaveBeenCalledWith({
        STYLES: "style1New"
      });
      expect(localSourceUpdateSpy).toHaveBeenCalledTimes(1);
    });

    it("should do nothing if the provided layerName in setStyle does not exist", () => {
      vi.spyOn(component["wmsSource"], "getParams").mockReturnValue({
        layers: ["layer1", "layer2"],
        STYLES: ["style1", "style2"]
      });

      component.setStyle("styleNew", "layerUnknown");

      expect(wmsSpy).toHaveBeenCalledTimes(0);
    });
  });

  it("should set the DPI options for all types of servers if devicePixelRatio > 1", () => {
    const params: {
      [x: string]: any;
    } = {};

    component["addDpiToParams"](params, 3);

    expect(params).toEqual({ DPI: 270, MAP_RESOLUTION: 270 });
  });

  it("should not set the DPI options if devicePixelRatio == 1", () => {
    const params: {
      [x: string]: any;
    } = {};

    component["addDpiToParams"](params, 1);

    expect(params).toEqual({});
  });

  it.each([true, false])(
    "should only request feature info on a single click when the layer is visible (visible: %s)",
    (visible) => {
      const event = { coordinate } as MapBrowserEvent;
      vi.spyOn(component["olLayer"], "isVisible").mockReturnValue(visible);
      const getFeatureInfoSpy = vi
        .spyOn(component, "getFeatureInfo")
        .mockImplementation(() => undefined);

      component["handleSingleClick"](event);

      expect(getFeatureInfoSpy).toHaveBeenCalledTimes(visible ? 1 : 0);
      if (visible) {
        expect(getFeatureInfoSpy).toHaveBeenCalledWith(event);
      }
    }
  );

  it("when getFeatureInfoOnSingleclick is true, add singleclick listener to map", () => {
    const mapEventsServicespy = vi.spyOn(
      mapEventsService,
      "getSingleclickObservableForMap"
    );

    component.options.set({ getFeatureInfoOnSingleclick: true });
    component.ngOnInit();

    expect(mapEventsServicespy).toHaveBeenCalled();
    expect(component["singleclick"]).toBeDefined();
  });

  it("when options.getFeatureInfoOnSingleclick is true, add singleclick listener to map", () => {
    const mapEventsServicespy = vi.spyOn(
      mapEventsService,
      "getSingleclickObservableForMap"
    );

    component.options.set({ getFeatureInfoOnSingleclick: true });
    component.ngOnInit();

    expect(mapEventsServicespy).toHaveBeenCalled();
    expect(component["singleclick"]).toBeDefined();
  });

  it("when options.maxFeaturesOnSingleclick is set, maxFeaturesOnSingleclick should be set on component", () => {
    component.options.set({ maxFeaturesOnSingleclick: 15 });
    component.ngOnInit();

    expect(component["maxFeaturesOnSingleclick"]).toBe(15);
  });

  function setWMSKaartlaagVariables(nameLayer: string) {
    component.options.set({
      attributions: "test-attribution",
      getFeatureInfoQueryLayers: ["testQueryLayer"],
      layerName: nameLayer,
      layers: ["testlayer"],
      minResolution: 0,
      maxResolution: 100,
      url: "test.url",
      zIndex: 123
    });
  }
});
