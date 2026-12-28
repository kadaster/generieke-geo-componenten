import type { MockedObject } from "vitest";
import { expectTypeOf } from "vitest";
import { TestBed } from "@angular/core/testing";
import { GgcLayerService } from "./ggc-layer.service";
import { WmtsLayerOptions } from "../model/wmts-layer.model";
import {
  provideHttpClient,
  withInterceptorsFromDi
} from "@angular/common/http";
import { CoreWmsWmtsCapabilitiesRequestService } from "./core-wms-wmts-capabilities-request.service";
import { of, Subject, throwError } from "rxjs";
import { WmsLayerOptions } from "../model/wms-layer.model";
import { CoreMapService } from "../../map/service/core-map.service";
import OlMap from "ol/Map";
import {
  DEFAULT_MAPINDEX,
  LayerChangedEventTrigger,
  Style,
  Webservice2DType
} from "@kadaster/ggc-models";
import { createWmtsCapabilitiesMock } from "./mock/wmts-capabilities.mock";
import { GgcCapabilitiesService } from "./ggc-capabilities.service";
import Feature from "ol/Feature";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import { Webservice } from "../model/webservice.model";
import { AbstractConfigurableLayerOptions } from "../model/abstract-layer.model";

describe("LayerService", () => {
  let service: GgcLayerService;
  let capSpy: MockedObject<CoreWmsWmtsCapabilitiesRequestService>;
  let coreMapServiceSpy: MockedObject<CoreMapService>;

  const MAP_INDEX = "testMap";
  const defaultStyles: Style[] = [
    {
      name: "default",
      title: "Default style",
      legend: { legendUrl: "default-legend" }
    },
    {
      name: "contrast",
      title: "Contrast style",
      legend: { legendUrl: "contrast-legend" }
    }
  ];

  beforeEach(() => {
    coreMapServiceSpy = {
      getLayer: vi.fn().mockName("CoreMapService.getLayer"),
      checkMapIndex: vi
        .fn()
        .mockName("CoreMapService.checkMapIndex")
        .mockReturnValue(true),
      getLayerChangedObservable: vi
        .fn()
        .mockName("coreMapService.getLayerChangedObservable")
        .mockReturnValue(of()),
      getMap: vi
        .fn()
        .mockName("coreMapService.getMap")
        .mockReturnValue({
          addLayer: vi.fn(),
          removeLayer: vi.fn()
        } as unknown as OlMap),
      emitLayerChangedEvent: vi.fn()
    } as unknown as MockedObject<CoreMapService>;
    capSpy = {
      getCapabilitiesForUrl: vi
        .fn()
        .mockName("CapabilitiesService.getCapabilitiesForUrl")
        .mockReturnValue(of({})),
      optionsFromCapabilities: vi
        .fn()
        .mockName("CapabilitiesService.optionsFromCapabilities")
    } as unknown as MockedObject<CoreWmsWmtsCapabilitiesRequestService>;

    TestBed.configureTestingModule({
      providers: [
        GgcLayerService,
        provideHttpClient(withInterceptorsFromDi()),
        // { provide: GgcMapService, useValue: mapServiceSpy },
        { provide: CoreWmsWmtsCapabilitiesRequestService, useValue: capSpy },
        { provide: CoreMapService, useValue: coreMapServiceSpy }
      ]
    });

    service = TestBed.inject(GgcLayerService);
  });

  afterEach(() => {
    delete (globalThis as any).createComponent;
  });

  it("should add a WMS layer if layerId is not set but generated", () => {
    const layerOptions: WmsLayerOptions = {
      mapIndex: "testMap",
      url: "wmsTestUrl"
    };

    vi.spyOn(service, "addWmsLayer");
    const layerId = service.addWmsLayer(layerOptions);
    service.addWmsLayer(layerOptions);

    expect(isUUID(layerId!)).toBe(true);
    expect(service.addWmsLayer).toHaveBeenCalled();
    expect(capSpy.getCapabilitiesForUrl).toHaveBeenCalledWith(
      "wmsTestUrl",
      "WMS",
      false
    );
  });

  it("should add a WMTS layer and initialize it", () => {
    const layerOptions: WmtsLayerOptions = {
      mapIndex: "testMap",
      layerId: "wmtsLayer",
      url: "wmtsTestUrl",
      layer: "testLayer",
      minResolution: 100,
      maxResolution: 1000,
      attributions: "WMTS Test Attribution",
      getFeatureInfoOnSingleclick: false
    };

    capSpy.getCapabilitiesForUrl.mockReturnValue(
      of(createWmtsCapabilitiesMock("testLayer"))
    );
    vi.spyOn(service, "addWmtsLayer");

    const layerId = service.addWmtsLayer(layerOptions);

    expect(service.addWmtsLayer).toHaveBeenCalled();
    expect(layerId).toBe("wmtsLayer");
    expect(capSpy.getCapabilitiesForUrl).toHaveBeenCalledWith(
      "wmtsTestUrl",
      "WMTS",
      false
    );
  });

  it("should add a WMTS layer if layerId is not set, but generated", () => {
    const layerOptions: WmtsLayerOptions = {
      mapIndex: "testMap",
      url: "wmtsTestUrl",
      layer: "testLayer",
      minResolution: 100,
      maxResolution: 1000,
      attributions: "WMTS Test Attribution",
      getFeatureInfoOnSingleclick: false
    };

    vi.spyOn(service, "addWmtsLayer");
    capSpy.getCapabilitiesForUrl.mockReturnValue(
      of(createWmtsCapabilitiesMock("testLayer"))
    );
    const layerId = service.addWmtsLayer(layerOptions);

    expect(isUUID(layerId!)).toBe(true);
    expect(service.addWmtsLayer).toHaveBeenCalled();
    expect(capSpy.getCapabilitiesForUrl).toHaveBeenCalled();
  });

  it("should remove a layer", () => {
    const mockLayer = {
      get: vi.fn().mockReturnValue(undefined)
    };
    const mockMap = {
      removeLayer: vi.fn()
    };

    coreMapServiceSpy.getLayer.mockReturnValue(mockLayer as any);
    coreMapServiceSpy.getMap.mockReturnValue(mockMap as any);

    service.removeLayer("testMap", "testLayer");

    expect(coreMapServiceSpy.getLayer).toHaveBeenCalledWith(
      "testLayer",
      "testMap"
    );
    expect(mockMap.removeLayer).toHaveBeenCalledWith(mockLayer);
  });

  it("should not remove a layer if it does not exist", () => {
    coreMapServiceSpy.getLayer.mockReturnValue(undefined);

    service.removeLayer("testMap", "nonexistentLayer");

    expect(coreMapServiceSpy.getLayer).toHaveBeenCalledWith(
      "nonexistentLayer",
      "testMap"
    );
    expect(coreMapServiceSpy.getMap).not.toHaveBeenCalled();
  });

  it("should return all active legends", () => {
    service["mapConfigurations"].set(DEFAULT_MAPINDEX, [
      {
        url: "url",
        type: Webservice2DType.WMTS,
        title: "serviceTitle1",
        layers: [
          {
            layerId: "id1",
            title: "layerTitle1",
            activeLegend: { legendUrl: "legendUrlId1" }
          },
          {
            layerId: "id2",
            activeLegend: { legendUrl: "legendUrlId2" }
          }
        ]
      }
    ]);
    vi.spyOn(service, "isVisible").mockImplementation((id) => {
      if (id == "id1") return true;
      if (id == "id2") return false;
      return false;
    });
    vi.spyOn(service, "getEnabled").mockImplementation(() => {
      return true;
    });
    expect(service.getCurrentActiveLegends(DEFAULT_MAPINDEX)).toEqual([
      {
        layerId: "id1",
        legend: { legendUrl: "legendUrlId1" },
        serviceTitle: "serviceTitle1",
        layerTitle: "layerTitle1",
        layerEnabled: true,
        legendIndex: undefined
      }
    ]);
  });

  describe("styles", () => {
    it("should return the configured styles of a layer", () => {
      const webservice = createStyledWebservice();

      service["mapConfigurations"].set(MAP_INDEX, [webservice as any]);

      expect(service.getStyles("layer1", MAP_INDEX)).toEqual(
        webservice.layers[0].styles
      );
    });

    it("should return the active style of a layer", () => {
      const webservice = createStyledWebservice({
        activeStyle: "contrast"
      });

      service["mapConfigurations"].set(MAP_INDEX, [webservice as any]);

      expect(service.getActiveStyle("layer1", MAP_INDEX)).toEqual(
        webservice.layers[0].styles[1]
      );
    });

    it("should complete layer defaults in a reusable helper", () => {
      const layerConfig = {
        layerId: "layer1",
        styles: defaultStyles,
        visible: undefined
      };

      const result = service["setLayerOptionsDefaults"](layerConfig);

      expect(result).toBe(layerConfig);
      expect(result.activeStyle).toBe("default");
      expect(result.visible).toBe(true);
      expect(result.activeLegend).toEqual({ legendUrl: "default-legend" });
    });

    it("should complete layer defaults before adding a layer directly", () => {
      const layerConfig: any = {
        mapIndex: MAP_INDEX,
        layerId: "layer1",
        styles: defaultStyles
      };
      const addWmsLayerSpy = vi
        .spyOn(service, "addWmsLayer")
        .mockReturnValue("layer1");

      service.addLayer(layerConfig as any, Webservice2DType.WMS);

      expect(addWmsLayerSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          visible: true,
          activeStyle: "default",
          activeLegend: { legendUrl: "default-legend" }
        })
      );
      expect(layerConfig.visible).toBe(true);
      expect(layerConfig.activeStyle).toBe("default");
      expect(layerConfig.activeLegend).toEqual({ legendUrl: "default-legend" });
    });

    it("should request capabilities when adding a layer directly with useCapabilities true", () => {
      const layerConfig: any = {
        mapIndex: MAP_INDEX,
        layerId: "layer1",
        useCapabilities: true
      };
      const mapCapabilitiesSpy = vi
        .spyOn(
          TestBed.inject(GgcCapabilitiesService),
          "mapCapabilitiesOnLayerOptions"
        )
        .mockImplementation((layerOptions) => of(layerOptions));
      vi.spyOn(service, "addWmsLayer").mockReturnValue("layer1");

      service.addLayer(layerConfig, Webservice2DType.WMS);

      expect(mapCapabilitiesSpy).toHaveBeenCalledWith(
        layerConfig,
        Webservice2DType.WMS
      );
    });

    it("should return the layerId when adding a layer", () => {
      vi.spyOn(service, "addWmsLayer").mockReturnValue("layer1");

      const layerId = service.addLayer(
        { mapIndex: MAP_INDEX, layerId: "layer1" },
        Webservice2DType.WMS
      );

      expect(layerId).toBe("layer1");
    });

    it("should keep layer defaults idempotent when applied more than once", () => {
      const layerConfig = {
        layerId: "layer1",
        styles: defaultStyles,
        visible: false,
        activeStyle: "contrast"
      };

      const first = service["setLayerOptionsDefaults"](layerConfig);
      const second = service["setLayerOptionsDefaults"](first);

      expect(second).toBe(layerConfig);
      expect(second.visible).toBe(false);
      expect(second.activeStyle).toBe("contrast");
      expect(second.activeLegend).toEqual({ legendUrl: "contrast-legend" });
    });

    it("should update the layer configuration in mapConfigurations by layerId", () => {
      const webservice = createStyledWebservice({
        activeStyle: "default",
        activeLegend: { legendUrl: "default-legend" }
      });

      service["mapConfigurations"].set(MAP_INDEX, [webservice as any]);

      const updatedLayer = service["updateMapConfigLayer"](
        { visible: false },
        "layer1",
        MAP_INDEX
      );

      expect(updatedLayer).toMatchObject({ layerId: "layer1", visible: false });
      expect(service.getLayerConfig("layer1", MAP_INDEX)?.visible).toBe(false);
    });

    it("should update the active style, the layer component and the legend", () => {
      const webservice = createStyledWebservice({
        activeStyle: "default",
        activeLegend: { legendUrl: "default-legend" }
      });
      const layerComponent = {
        setActiveStyle: vi.fn()
      };
      const legendRemovedEvents: Array<{ layerId: string; mapIndex: string }> =
        [];
      const legendAddedEvents: Array<{
        mapIndex: string;
        legend: { layerId: string; legend: { legendUrl: string } | undefined };
      }> = [];

      service["mapConfigurations"].set(MAP_INDEX, [webservice as any]);
      service["mapLayerComponents"].set(
        `${MAP_INDEX}:layer1`,
        layerComponent as any
      );
      service
        .getLegendRemovedObservable()
        .subscribe((event) => legendRemovedEvents.push(event));
      service.getLegendAddedObservable().subscribe((event) => {
        legendAddedEvents.push(event as any);
      });
      vi.spyOn(service, "getEnabled").mockReturnValue(true);

      service.setActiveStyle("contrast", "layer1", MAP_INDEX);

      expect(service.getLayerConfig("layer1", MAP_INDEX)?.activeStyle).toBe(
        "contrast"
      );
      expect(layerComponent.setActiveStyle).toHaveBeenCalledWith("contrast");
      expect(service.getLayerConfig("layer1", MAP_INDEX)?.activeLegend).toEqual(
        { legendUrl: "contrast-legend" }
      );
      expect(legendRemovedEvents).toEqual([
        { layerId: "layer1", mapIndex: MAP_INDEX }
      ]);
      expect(legendAddedEvents).toEqual([
        {
          mapIndex: MAP_INDEX,
          legend: expect.objectContaining({
            layerId: "layer1",
            legend: { legendUrl: "contrast-legend" }
          })
        }
      ]);
    });
  });

  describe("URL parameters", () => {
    it("should update a directly added GeoJSON layer without replacing it", () => {
      const map = coreMapServiceSpy.getMap(MAP_INDEX);
      const addLayer = vi.spyOn(map, "addLayer");
      service.addGeojsonLayer({
        layerId: "perceel",
        mapIndex: MAP_INDEX,
        url: "https://example.test/data.geojson?f=json"
      });
      const layer = addLayer.mock.calls[0][0];
      if (!(layer instanceof VectorLayer)) {
        throw new Error("Expected a vector layer");
      }
      coreMapServiceSpy.getLayer.mockReturnValue(layer);

      service.setUrlParameters(
        [{ parameterName: "filter", parameterValue: "nieuw" }],
        "perceel",
        MAP_INDEX
      );

      expect(layer.getSource()?.getUrl()).toBe(
        "https://example.test/data.geojson?f=json&filter=nieuw"
      );
      expect(addLayer).toHaveBeenCalledTimes(1);
      expect(map.removeLayer).not.toHaveBeenCalled();
    });

    it("should retain parameters for an inactive configured layer on the selected map", () => {
      const webservice: Webservice = {
        type: Webservice2DType.GEOJSON,
        url: "https://example.test/data.geojson",
        layers: [{ layerId: "perceel", visible: false }]
      };
      const otherWebservice: Webservice = {
        type: Webservice2DType.GEOJSON,
        url: "https://example.test/other.geojson",
        layers: [{ layerId: "perceel", visible: false }]
      };
      service.loadWebservices([webservice], MAP_INDEX);
      service.loadWebservices([otherWebservice], "other-map");
      const urlParameters = [
        { parameterName: "filter", parameterValue: "nieuw" }
      ];

      service.setUrlParameters(urlParameters, "perceel", MAP_INDEX);

      expect(service.getLayerConfig("perceel", MAP_INDEX)).toMatchObject({
        url: "https://example.test/data.geojson",
        urlParameters
      });
      expect(service.getLayerConfig("perceel", "other-map")).not.toHaveProperty(
        "urlParameters"
      );

      const addGeojsonLayer = vi
        .spyOn(service, "addGeojsonLayer")
        .mockReturnValue("perceel");
      service.toggleVisibility("perceel", MAP_INDEX);
      expect(addGeojsonLayer).toHaveBeenCalledWith(
        expect.objectContaining({ urlParameters })
      );
    });
  });

  describe("layer features", () => {
    let defaultVectorSource: VectorSource;
    let otherVectorSource: VectorSource;
    let defaultFeature: Feature;
    let otherFeature: Feature;

    beforeEach(() => {
      defaultFeature = new Feature();
      otherFeature = new Feature();
      defaultVectorSource = new VectorSource({ features: [defaultFeature] });
      otherVectorSource = new VectorSource({ features: [otherFeature] });
      const defaultVectorLayer = new VectorLayer({
        source: defaultVectorSource
      });
      const otherVectorLayer = new VectorLayer({ source: otherVectorSource });
      const geojsonWebservice: Webservice = {
        type: Webservice2DType.GEOJSON,
        url: "https://example.test/data.geojson",
        layers: [{ layerId: "perceel", visible: false }]
      };
      const wmsWebservice: Webservice = {
        type: Webservice2DType.WMS,
        url: "https://example.test/wms",
        layers: [{ layerId: "wms", visible: false }]
      };
      service.loadWebservices(
        [geojsonWebservice, wmsWebservice],
        DEFAULT_MAPINDEX
      );
      service.loadWebservices(
        [
          {
            type: Webservice2DType.GEOJSON,
            url: "https://example.test/other.geojson",
            layers: [{ layerId: "perceel", visible: false }]
          }
        ],
        MAP_INDEX
      );
      coreMapServiceSpy.getLayer.mockImplementation((layerId, mapIndex) => {
        if (layerId !== "perceel") {
          return undefined;
        }
        return mapIndex === MAP_INDEX ? otherVectorLayer : defaultVectorLayer;
      });
      coreMapServiceSpy.getLayer.mockClear();
    });

    it("should add features without removing existing features on the selected map", () => {
      const newFeature = new Feature();

      service.addFeaturesToGeoJsonLayer([newFeature], "perceel", MAP_INDEX);

      expect(otherVectorSource.getFeatures()).toHaveLength(2);
      expect(otherVectorSource.getFeatures()).toEqual(
        expect.arrayContaining([otherFeature, newFeature])
      );
      expect(defaultVectorSource.getFeatures()).toEqual([defaultFeature]);
      expect(coreMapServiceSpy.getLayer).toHaveBeenCalledWith(
        "perceel",
        MAP_INDEX
      );
    });

    it("should add features to the default map when no map index is supplied", () => {
      const newFeature = new Feature();

      service.addFeaturesToGeoJsonLayer([newFeature], "perceel");

      expect(defaultVectorSource.getFeatures()).toHaveLength(2);
      expect(defaultVectorSource.getFeatures()).toEqual(
        expect.arrayContaining([defaultFeature, newFeature])
      );
      expect(otherVectorSource.getFeatures()).toEqual([otherFeature]);
      expect(coreMapServiceSpy.getLayer).toHaveBeenCalledWith(
        "perceel",
        DEFAULT_MAPINDEX
      );
    });

    it("should replace features on the default map when no map index is supplied", () => {
      const newFeature = new Feature();

      service.setFeaturesInGeoJsonLayer([newFeature], "perceel");

      expect(defaultVectorSource.getFeatures()).toEqual([newFeature]);
      expect(otherVectorSource.getFeatures()).toEqual([otherFeature]);
      expect(coreMapServiceSpy.getLayer).toHaveBeenCalledWith(
        "perceel",
        DEFAULT_MAPINDEX
      );
    });

    it("should remove all features when replacing them with an empty list", () => {
      service.setFeaturesInGeoJsonLayer([], "perceel", MAP_INDEX);

      expect(otherVectorSource.getFeatures()).toEqual([]);
      expect(defaultVectorSource.getFeatures()).toEqual([defaultFeature]);
      expect(coreMapServiceSpy.getLayer).toHaveBeenCalledWith(
        "perceel",
        MAP_INDEX
      );
    });

    it("should remove all features when replacing them with an empty list when no map index is supplied", () => {
      service.setFeaturesInGeoJsonLayer([], "perceel");
      expect(defaultVectorSource.getFeatures()).toHaveLength(0);
      expect(coreMapServiceSpy.getLayer).toHaveBeenCalledWith(
        "perceel",
        DEFAULT_MAPINDEX
      );
    });

    it.each(["wms", "unknown"])(
      "should leave layers unchanged when %s is not a configured GeoJSON layer",
      (layerId) => {
        const newFeature = new Feature();

        service.addFeaturesToGeoJsonLayer([newFeature], layerId);
        service.setFeaturesInGeoJsonLayer([newFeature], layerId);

        expect(coreMapServiceSpy.getLayer).not.toHaveBeenCalled();
        expect(defaultVectorSource.getFeatures()).toEqual([defaultFeature]);
        expect(otherVectorSource.getFeatures()).toEqual([otherFeature]);
      }
    );
  });

  describe("loadWebservices", () => {
    function createWebservice(layerOverrides: any = {}) {
      return {
        url: "http://test-url",
        type: Webservice2DType.WMS,
        title: "testService",
        layers: [
          {
            layerId: "layer1",
            ...layerOverrides
          }
        ]
      };
    }

    it.each([
      { visible: true, persistent: undefined, shouldAdd: true },
      { visible: undefined, persistent: undefined, shouldAdd: true },
      { visible: false, persistent: undefined, shouldAdd: false },
      { visible: true, persistent: true, shouldAdd: true },
      { visible: false, persistent: true, shouldAdd: true }
    ])(
      "should handle visibility correctly",
      ({ visible, persistent, shouldAdd }) => {
        const webservice = createWebservice({ visible, persistent });

        const addLayerSpy = vi
          .spyOn(service, "addLayer")
          .mockReturnValue("layer1");

        service.loadWebservices([webservice as any], MAP_INDEX);

        if (shouldAdd) {
          expect(addLayerSpy).toHaveBeenCalledTimes(1);
        } else {
          expect(addLayerSpy).not.toHaveBeenCalled();
        }
      }
    );

    it("should set extra properties on layers", () => {
      const webservice = createWebservice();

      service.loadWebservices([webservice as any], MAP_INDEX);

      const layer = webservice.layers[0];

      expect(layer.url).toBe("http://test-url");
      expect(layer.mapIndex).toBe(MAP_INDEX);
      expect(layer.visible).toBe(true); // default applied
    });

    it("should preserve explicit visible=false", () => {
      const webservice = createWebservice({ visible: false });

      service.loadWebservices([webservice as any], MAP_INDEX);

      const layer = webservice.layers[0];

      expect(layer.visible).toBe(false);
    });

    it("should emit LAYER_INITIALIZED for every layer", () => {
      const webservice = {
        url: "url",
        type: Webservice2DType.WMS,
        layers: [{ layerId: "l1" }, { layerId: "l2", visible: false }]
      };

      const emitSpy = vi.spyOn(service as any, "emitLayerChanged");

      service.loadWebservices([webservice as any], MAP_INDEX);

      expect(emitSpy).toHaveBeenCalledWith(
        "l1",
        MAP_INDEX,
        LayerChangedEventTrigger.LAYER_INITIALIZED
      );

      expect(emitSpy).toHaveBeenCalledWith(
        "l2",
        MAP_INDEX,
        LayerChangedEventTrigger.LAYER_INITIALIZED
      );

      expect(emitSpy).toHaveBeenCalledTimes(2);
    });

    it("should keep the existing layerId when addLayer returns undefined", () => {
      const webservice = createWebservice();
      const addLayerSpy = vi
        .spyOn(service, "addLayer")
        .mockReturnValue(undefined);

      service.loadWebservices([webservice as any], MAP_INDEX);

      expect(addLayerSpy).toHaveBeenCalledTimes(1);
      expect(webservice.layers[0].layerId).toBe("layer1");
      expect(service.getLayerConfig("layer1", MAP_INDEX)?.layerId).toBe(
        "layer1"
      );
    });

    it("should select the first style as activeStyle when activeStyle is missing", () => {
      const webservice = createStyledWebservice();
      vi.spyOn(service, "addLayer").mockReturnValue("layer1");

      service.loadWebservices([webservice as any], MAP_INDEX);

      expect(service.getLayerConfig("layer1", MAP_INDEX)?.activeStyle).toBe(
        "default"
      );
    });

    it("should set the activeLegend from the configured activeStyle", () => {
      const webservice = createStyledWebservice({
        activeStyle: "contrast"
      });
      vi.spyOn(service, "addLayer").mockReturnValue("layer1");

      service.loadWebservices([webservice as any], MAP_INDEX);

      expect(service.getLayerConfig("layer1", MAP_INDEX)?.activeLegend).toEqual(
        { legendUrl: "contrast-legend" }
      );
    });

    it("should set the activeLegend from the first style when activeStyle is missing", () => {
      const webservice = createStyledWebservice();
      vi.spyOn(service, "addLayer").mockReturnValue("layer1");

      service.loadWebservices([webservice as any], MAP_INDEX);

      expect(service.getLayerConfig("layer1", MAP_INDEX)?.activeLegend).toEqual(
        { legendUrl: "default-legend" }
      );
    });

    describe("layers loaded from capabilities", () => {
      let capabilitiesService: GgcCapabilitiesService;

      beforeEach(() => {
        capabilitiesService = TestBed.inject(GgcCapabilitiesService);
      });

      it("should allow at most one layer filter in the Webservice type", () => {
        type WebserviceWithBothFilters = {
          url: string;
          type: Webservice2DType;
          includeLayers: string[];
          excludeLayers: string[];
        };
        expectTypeOf<WebserviceWithBothFilters>().not.toExtend<Webservice>();
      });

      it.each([
        {
          description: "include only matching layer names case-insensitively",
          filter: { includeLayers: ["roads", "missing"] },
          expectedNames: ["roads"]
        },
        {
          description: "preserve capabilities order for included layers",
          filter: { includeLayers: ["water", "roads"] },
          expectedNames: ["roads", "water"]
        },
        {
          description: "exclude only matching layer names case-insensitively",
          filter: { excludeLayers: ["RoAdS", "missing"] },
          expectedNames: ["roads:detail", "water"]
        },
        {
          description: "keep all layers without a filter",
          filter: {},
          expectedNames: ["roads", "roads:detail", "water"]
        },
        {
          description: "keep all layers with an empty include filter",
          filter: { includeLayers: [] },
          expectedNames: ["roads", "roads:detail", "water"]
        },
        {
          description: "keep all layers with an empty exclude filter",
          filter: { excludeLayers: [] },
          expectedNames: ["roads", "roads:detail", "water"]
        },
        {
          description: "match included layer names case-insensitively",
          filter: { includeLayers: ["ROADS", "missing"] },
          expectedNames: ["roads"]
        },
        {
          description: "initialise no layers when all are excluded",
          filter: { excludeLayers: ["roads", "roads:detail", "water"] },
          expectedNames: []
        }
      ])("should $description", ({ filter, expectedNames }) => {
        vi.spyOn(
          capabilitiesService,
          "getServiceFromCapabilities"
        ).mockReturnValue(
          of({
            url: "url",
            type: "WMS",
            layers: ["roads", "roads:detail", "water"].map((name) => ({
              name,
              title: name,
              styles: []
            }))
          })
        );
        const layerCapabilitiesSpy = vi
          .spyOn(capabilitiesService, "mapCapabilitiesOnLayerOptions")
          .mockImplementation((layerOptions) => of(layerOptions));
        const addLayerSpy = vi
          .spyOn(service, "addLayer")
          .mockImplementation((layerOptions) => layerOptions.layerId);
        const onWebserviceInitialised = vi.fn();
        service
          .getWebserviceInitialisedObservable()
          .subscribe(onWebserviceInitialised);
        const webservice: Webservice = {
          url: "url",
          type: Webservice2DType.WMS,
          serviceId: "service",
          ...filter
        };

        service.loadWebservices([webservice], MAP_INDEX);

        const layers = service.getLayerConfigs(MAP_INDEX)?.[0].layers ?? [];
        expect(layers.map((layer) => layer.layerName)).toEqual(expectedNames);
        for (const layer of layers) {
          expect(layer.layerId).toEqual(expect.any(String));
        }
        expect(layerCapabilitiesSpy).toHaveBeenCalledTimes(
          expectedNames.length
        );
        expect(addLayerSpy).toHaveBeenCalledTimes(expectedNames.length);
        const event = {
          mapIndex: MAP_INDEX,
          serviceId: "service",
          layerIds: layers.map((layer) => layer.layerId)
        };
        expect(onWebserviceInitialised).toHaveBeenCalledExactlyOnceWith(event);
        expect(service.getInitialisedWebservices(MAP_INDEX)).toEqual([event]);
      });

      it("should apply the filter again when the same webservice is reloaded", () => {
        vi.spyOn(
          capabilitiesService,
          "getServiceFromCapabilities"
        ).mockReturnValue(
          of({
            url: "url",
            type: "WMS",
            layers: ["roads", "water"].map((name) => ({
              name,
              title: name,
              styles: []
            }))
          })
        );
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnLayerOptions"
        ).mockImplementation((layerOptions) => of(layerOptions));
        vi.spyOn(service, "addLayer").mockImplementation(
          (layerOptions) => layerOptions.layerId
        );
        const webservice: Webservice = {
          url: "url",
          type: Webservice2DType.WMS,
          includeLayers: ["roads"]
        };

        service.loadWebservices([webservice], MAP_INDEX);
        service.loadWebservices([webservice], MAP_INDEX);

        const layers = service.getLayerConfigs(MAP_INDEX)?.[0].layers ?? [];
        expect(layers.map((layer) => layer.layerName)).toEqual(["roads"]);
        expect(service.getInitialisedWebservices(MAP_INDEX)).toEqual([
          {
            mapIndex: MAP_INDEX,
            serviceId: undefined,
            layerIds: layers.map((layer) => layer.layerId)
          }
        ]);
      });

      it("should preserve the empty initialisation event when service capabilities fail", () => {
        vi.spyOn(
          capabilitiesService,
          "getServiceFromCapabilities"
        ).mockReturnValue(throwError(() => new Error("capabilities error")));
        const addLayerSpy = vi.spyOn(service, "addLayer");
        const onWebserviceInitialised = vi.fn();
        service
          .getWebserviceInitialisedObservable()
          .subscribe(onWebserviceInitialised);
        const webservice: Webservice = {
          url: "url",
          type: Webservice2DType.WMS,
          serviceId: "service",
          includeLayers: ["roads"]
        };

        service.loadWebservices([webservice], MAP_INDEX);

        expect(addLayerSpy).not.toHaveBeenCalled();
        expect(onWebserviceInitialised).toHaveBeenCalledExactlyOnceWith({
          mapIndex: MAP_INDEX,
          serviceId: "service",
          layerIds: []
        });
      });

      it("should not request capabilities for a webservice with existing layers", () => {
        const mapCapabilitiesSpy = vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnWebservice"
        );
        vi.spyOn(service, "addLayer").mockReturnValue("layer1");

        service.loadWebservices([createWebservice()], MAP_INDEX);

        expect(mapCapabilitiesSpy).not.toHaveBeenCalled();
      });

      it("should fill the layer config from the capabilities and set useCapabilities to false", () => {
        const mapCapabilitiesSpy = vi
          .spyOn(capabilitiesService, "mapCapabilitiesOnLayerOptions")
          .mockImplementation((layerOptions) =>
            of({
              ...layerOptions,
              title: "Capabilities title",
              minResolution: 1,
              maxResolution: 100
            })
          );
        const addLayerSpy = vi
          .spyOn(service, "addLayer")
          .mockReturnValue("layer1");

        service.loadWebservices(
          [createWebservice({ useCapabilities: true })],
          MAP_INDEX
        );

        expect(mapCapabilitiesSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            layerId: "layer1",
            url: "http://test-url"
          }),
          Webservice2DType.WMS
        );
        const layerConfig = service.getLayerConfig("layer1", MAP_INDEX);
        expect(layerConfig).toEqual(
          expect.objectContaining({
            title: "Capabilities title",
            minResolution: 1,
            maxResolution: 100,
            useCapabilities: false,
            visible: true
          })
        );
        expect(addLayerSpy).toHaveBeenCalledWith(
          layerConfig,
          Webservice2DType.WMS
        );
      });

      it("should not request capabilities again when the layer configs are reloaded", () => {
        const mapCapabilitiesSpy = vi
          .spyOn(capabilitiesService, "mapCapabilitiesOnLayerOptions")
          .mockImplementation((layerOptions) => of(layerOptions));
        vi.spyOn(service, "addLayer").mockReturnValue("layer1");
        service.loadWebservices(
          [createWebservice({ useCapabilities: true })],
          MAP_INDEX
        );

        service.loadWebservices(service.getLayerConfigs(MAP_INDEX)!, MAP_INDEX);

        expect(mapCapabilitiesSpy).toHaveBeenCalledTimes(1);
      });

      it("should initialise the layer and keep useCapabilities true when requesting the capabilities fails", () => {
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnLayerOptions"
        ).mockReturnValue(throwError(() => new Error("capabilities error")));
        const addLayerSpy = vi
          .spyOn(service, "addLayer")
          .mockReturnValue("layer1");
        const emitSpy = vi.spyOn(service as any, "emitLayerChanged");

        service.loadWebservices(
          [createWebservice({ useCapabilities: true })],
          MAP_INDEX
        );

        expect(emitSpy).toHaveBeenCalledWith(
          "layer1",
          MAP_INDEX,
          LayerChangedEventTrigger.LAYER_INITIALIZED
        );
        expect(addLayerSpy).toHaveBeenCalledTimes(1);
        expect(
          service.getLayerConfig("layer1", MAP_INDEX)?.useCapabilities
        ).toBe(true);
      });

      it("should store the styles from the capabilities on the layer config and allow switching the active style and legend by layerId", () => {
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnLayerOptions"
        ).mockImplementation((layerOptions) =>
          of({ ...layerOptions, styles: defaultStyles })
        );

        service.loadWebservices(
          [
            createWebservice({
              layerName: "laag",
              useCapabilities: true
            }) as any
          ],
          MAP_INDEX
        );

        expect(service.getLayerConfig("layer1", MAP_INDEX)?.layerId).toBe(
          "layer1"
        );
        expect(service.getStyles("layer1", MAP_INDEX)).toEqual(defaultStyles);

        vi.spyOn(service, "getEnabled").mockReturnValue(true);
        service.setActiveStyle("contrast", "layer1", MAP_INDEX);

        expect(service.getActiveStyle("layer1", MAP_INDEX)?.name).toBe(
          "contrast"
        );
        expect(
          service.getLayerConfig("layer1", MAP_INDEX)?.activeLegend
        ).toEqual({ legendUrl: "contrast-legend" });
      });

      it.each([
        {
          description: "select the first remaining style",
          activeStyle: undefined,
          expectedActiveStyle: "contrast",
          expectedLegend: { legendUrl: "contrast-legend" }
        },
        {
          description:
            "preserve an explicitly configured excluded active style",
          activeStyle: "default",
          expectedActiveStyle: "default",
          expectedLegend: undefined
        }
      ])(
        "should $description after filtering capabilities styles",
        ({ activeStyle, expectedActiveStyle, expectedLegend }) => {
          vi.spyOn(
            capabilitiesService,
            "getServiceFromCapabilities"
          ).mockReturnValue(
            of({
              url: "http://test-url",
              type: "WMS",
              layers: [
                {
                  name: "laag",
                  title: "Laag",
                  styles: [
                    { name: "default", legendURL: "default-legend" },
                    { name: "contrast", legendURL: "contrast-legend" }
                  ]
                }
              ]
            })
          );
          vi.spyOn(service, "addLayer").mockReturnValue("layer1");
          const webservice: Webservice = {
            url: "http://test-url",
            type: Webservice2DType.WMS,
            layers: [
              {
                layerId: "layer1",
                layerName: "laag",
                useCapabilities: true,
                excludeStyles: ["default"],
                activeStyle
              }
            ]
          };

          service.loadWebservices([webservice], MAP_INDEX);

          expect(service.getStyles("layer1", MAP_INDEX)).toEqual([
            {
              name: "contrast",
              title: "contrast",
              legend: { legendUrl: "contrast-legend" }
            }
          ]);
          expect(service.getLayerConfig("layer1", MAP_INDEX)).toEqual(
            expect.objectContaining({
              activeStyle: expectedActiveStyle,
              activeLegend: expectedLegend,
              useCapabilities: false
            })
          );
        }
      );

      it("should not apply filters or fetch styles when useCapabilities is false", () => {
        const consoleErrorSpy = vi
          .spyOn(console, "error")
          .mockImplementation(() => {});
        const mapCapabilitiesSpy = vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnLayerOptions"
        );
        vi.spyOn(service, "addLayer").mockReturnValue("layer1");
        const webservice: Webservice = {
          url: "http://test-url",
          type: Webservice2DType.WMS,
          layers: [
            {
              layerId: "layer1",
              styles: defaultStyles,
              excludeStyles: ["default"],
              activeStyle: "default",
              useCapabilities: false
            }
          ]
        };

        service.loadWebservices([webservice], MAP_INDEX);

        expect(mapCapabilitiesSpy).not.toHaveBeenCalled();
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          expect.stringContaining(
            "Warning: Layer layer1 has includeStyles or excludeStyles"
          )
        );
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          expect.stringContaining("Styles will not be filtered.")
        );
        expect(service.getStyles("layer1", MAP_INDEX)).toEqual(defaultStyles);
        expect(service.getLayerConfig("layer1", MAP_INDEX)?.activeStyle).toBe(
          "default"
        );
      });

      it("should retain initialised webservice events for the current map configuration", () => {
        const capabilitiesService = TestBed.inject(GgcCapabilitiesService);
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnWebservice"
        ).mockImplementation((webservice) => of(webservice));
        const webservice = {
          url: "url",
          type: Webservice2DType.WMS,
          serviceId: "service",
          layers: [{ layerId: "layer", visible: false }]
        };
        service.loadWebservices([webservice], MAP_INDEX);

        expect(service.getInitialisedWebservices(MAP_INDEX)).toEqual([
          { mapIndex: MAP_INDEX, serviceId: "service", layerIds: ["layer"] }
        ]);
        expect(service.getInitialisedWebservices("another-map")).toEqual([]);
        service.loadWebservices([], MAP_INDEX);
        expect(service.getInitialisedWebservices(MAP_INDEX)).toEqual([]);
      });

      it("should emit the webservice event only after all layers are initialised", () => {
        const firstLayerCapabilities =
          new Subject<AbstractConfigurableLayerOptions>();
        const secondLayerCapabilities =
          new Subject<AbstractConfigurableLayerOptions>();
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnWebservice"
        ).mockImplementation((webservice) => of(webservice));
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnLayerOptions"
        ).mockImplementation((layerOptions) =>
          layerOptions.layerId === "first"
            ? firstLayerCapabilities
            : secondLayerCapabilities
        );
        const addLayerSpy = vi.spyOn(service, "addLayer").mockReturnValue("id");
        const onWebserviceInitialised = vi.fn();
        service
          .getWebserviceInitialisedObservable()
          .subscribe(onWebserviceInitialised);
        const webservice: Webservice = {
          url: "url",
          type: Webservice2DType.WMS,
          serviceId: "service",
          layers: [
            { layerId: "first", useCapabilities: true },
            { layerId: "second", useCapabilities: true }
          ]
        };

        service.loadWebservices([webservice], MAP_INDEX);
        expect(onWebserviceInitialised).not.toHaveBeenCalled();
        expect(service.getInitialisedWebservices(MAP_INDEX)).toEqual([]);

        secondLayerCapabilities.next({ layerId: "second", title: "Second" });
        expect(addLayerSpy).toHaveBeenCalledTimes(1);
        expect(onWebserviceInitialised).not.toHaveBeenCalled();
        expect(service.getInitialisedWebservices(MAP_INDEX)).toEqual([]);

        firstLayerCapabilities.next({ layerId: "first", title: "First" });
        const event = {
          mapIndex: MAP_INDEX,
          serviceId: "service",
          layerIds: ["first", "second"]
        };
        expect(addLayerSpy).toHaveBeenCalledTimes(2);
        expect(service.getLayerConfig("first", MAP_INDEX)?.title).toBe("First");
        expect(service.getLayerConfig("second", MAP_INDEX)?.title).toBe(
          "Second"
        );
        expect(onWebserviceInitialised).toHaveBeenCalledExactlyOnceWith(event);
        expect(service.getInitialisedWebservices(MAP_INDEX)).toEqual([event]);
      });

      it("should emit the webservice event when there are no layers", () => {
        const mapCapabilitiesSpy = vi
          .spyOn(capabilitiesService, "mapCapabilitiesOnWebservice")
          .mockImplementation((webservice) => of(webservice));
        const onWebserviceInitialised = vi.fn();
        service
          .getWebserviceInitialisedObservable()
          .subscribe(onWebserviceInitialised);

        service.loadWebservices(
          [
            {
              url: "url",
              type: Webservice2DType.WMS,
              serviceId: "service",
              layers: []
            }
          ],
          MAP_INDEX
        );

        expect(mapCapabilitiesSpy).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ url: "url" }),
          Webservice2DType.WMS
        );
        expect(onWebserviceInitialised).toHaveBeenCalledExactlyOnceWith({
          mapIndex: MAP_INDEX,
          serviceId: "service",
          layerIds: []
        });
      });

      it("should emit the webservice event after a layer capabilities request fails", () => {
        const layerCapabilities =
          new Subject<AbstractConfigurableLayerOptions>();
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnWebservice"
        ).mockImplementation((webservice) => of(webservice));
        vi.spyOn(
          capabilitiesService,
          "mapCapabilitiesOnLayerOptions"
        ).mockReturnValue(layerCapabilities);
        const onWebserviceInitialised = vi.fn();
        service
          .getWebserviceInitialisedObservable()
          .subscribe(onWebserviceInitialised);

        service.loadWebservices(
          [
            {
              url: "url",
              type: Webservice2DType.WMS,
              serviceId: "service",
              layers: [
                {
                  layerId: "layer",
                  visible: false,
                  useCapabilities: true
                }
              ]
            }
          ],
          MAP_INDEX
        );
        expect(onWebserviceInitialised).not.toHaveBeenCalled();

        layerCapabilities.error(new Error("capabilities error"));
        expect(service.getLayerConfig("layer", MAP_INDEX)).toEqual(
          expect.objectContaining({ useCapabilities: true, visible: false })
        );
        expect(onWebserviceInitialised).toHaveBeenCalledExactlyOnceWith({
          mapIndex: MAP_INDEX,
          serviceId: "service",
          layerIds: ["layer"]
        });
      });
    });
  });

  it("should return layer configs for given mapIndex", () => {
    const config = [
      {
        url: "test-url",
        type: Webservice2DType.WMS,
        layers: [{ layerId: "layer-1", title: "Layer 1" }]
      }
    ];

    service["mapConfigurations"].set("testMap", config as any);
    const result = service.getLayerConfigs("testMap");
    expect(result).toEqual(config);
  });

  it("should reload a layer by removing and adding it again", () => {
    const removeSpy = vi.spyOn(service, "removeLayer");
    const addSpy = vi.spyOn(service as any, "addLayerFromMapConfig");

    service.reloadLayer("layer-1", "testMap");

    expect(removeSpy).toHaveBeenCalledWith("testMap", "layer-1");
    expect(addSpy).toHaveBeenCalledWith("layer-1", "testMap");
  });

  function isUUID(str: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
  }

  function createStyledLayer(layerOverrides: any = {}) {
    return {
      layerId: "layer1",
      title: "Layer 1",
      styles: defaultStyles.map((style) => ({
        ...style,
        legend: style.legend ? { ...style.legend } : undefined
      })),
      ...layerOverrides
    };
  }

  function createStyledWebservice(layerOverrides: any = {}) {
    return {
      url: "http://test-url",
      type: Webservice2DType.WMS,
      title: "testService",
      layers: [createStyledLayer(layerOverrides)]
    };
  }
});
