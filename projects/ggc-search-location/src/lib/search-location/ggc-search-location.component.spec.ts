import type { MockedObject } from "vitest";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { GgcSearchLocationComponent } from "./ggc-search-location.component";
import { PdokLocationApiService } from "../service/pdok-location-api.service";
import { GgcSearchLocationService } from "../service/ggc-location.service";
import { GgcSearchLocationConnectService } from "../service/connect.service";
import { of, Subject } from "rxjs";
import {
  SearchComponentEvent,
  SearchComponentEventTypes
} from "../model/search-component-event.model";
import { HttpErrorResponse, provideHttpClient } from "@angular/common/http";
import { SearchLocationOptions } from "../model/search-location-options.model";
import {
  PdokLocationApiSearchFeature,
  PdokLocationApiSearchResponse
} from "../model/pdok-location-api-collection.model";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { ViewerType } from "@kadaster/ggc-models";

describe("GgcSearchLocationComponent", () => {
  let component: GgcSearchLocationComponent;
  let fixture: ComponentFixture<GgcSearchLocationComponent>;

  let pdokServiceSpy: MockedObject<PdokLocationApiService>;
  let locationServiceSpy: MockedObject<GgcSearchLocationService>;
  let connectServiceSpy: MockedObject<GgcSearchLocationConnectService>;
  let mapServiceMock: any;

  const mockFeature = {
    id: "1",
    properties: { displayName: "Utrecht", href: "api/item/1" },
    geometry: { type: "Point", coordinates: [150000, 450000] }
  };

  const searchFeatureWithGeometry = (
    geometry: object
  ): PdokLocationApiSearchFeature => ({
    id: "1",
    type: "Feature",
    bbox: [0, 0, 10, 10],
    geometry,
    properties: {
      collection_geometry_type: "",
      collection_id: "",
      collection_version: 1,
      display_name: "Utrecht",
      highlight: "",
      href: [],
      score: 1
    }
  });

  beforeEach(() => {
    pdokServiceSpy = {
      setMinQueryLength: vi
        .fn()
        .mockName("PdokLocationApiService.setMinQueryLength"),
      setNumberOfSuggestions: vi
        .fn()
        .mockName("PdokLocationApiService.setNumberOfSuggestions"),
      searchOnTermChange: vi
        .fn()
        .mockName("PdokLocationApiService.searchOnTermChange"),
      setCustomCollections: vi
        .fn()
        .mockName("PdokLocationApiService.setCustomCollections"),
      item: vi.fn().mockName("PdokLocationApiService.item")
    } as MockedObject<PdokLocationApiService>;
    locationServiceSpy = {
      getLocationEventsObservable: vi
        .fn()
        .mockName("GgcSearchLocationService.getLocationEventsObservable"),
      getGeolocationPositionErrorObservable: vi
        .fn()
        .mockName(
          "GgcSearchLocationService.getGeolocationPositionErrorObservable"
        ),
      getLocation: vi.fn().mockName("GgcSearchLocationService.getLocation")
    } as MockedObject<GgcSearchLocationService>;
    connectServiceSpy = {
      getMapService: vi
        .fn()
        .mockName("GgcSearchLocationConnectService.getMapService")
    } as MockedObject<GgcSearchLocationConnectService>;
    mapServiceMock = {
      zoomToGeometryWithZoomOptions: vi
        .fn()
        .mockName("GgcMapService.zoomToGeometryWithZoomOptions"),
      markFeature: vi.fn().mockName("GgcMapService.markFeature"),
      zoomToExtent: vi.fn().mockName("GgcMapService.zoomToExtent"),
      clearHighlightLayer: vi.fn().mockName("GgcMapService.clearHighlightLayer")
    };

    pdokServiceSpy.searchOnTermChange.mockReturnValue(of(null));
    connectServiceSpy.getMapService.mockReturnValue(mapServiceMock);

    TestBed.configureTestingModule({
      imports: [GgcSearchLocationComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
      .overrideComponent(GgcSearchLocationComponent, {
        set: {
          providers: [
            { provide: PdokLocationApiService, useValue: pdokServiceSpy },
            { provide: GgcSearchLocationService, useValue: locationServiceSpy },
            {
              provide: GgcSearchLocationConnectService,
              useValue: connectServiceSpy
            }
          ]
        }
      })
      .compileComponents();

    fixture = TestBed.createComponent(GgcSearchLocationComponent);
    component = fixture.componentInstance;
  });

  describe("Initialisatie", () => {
    it("volgt de conditionele inputquery", () => {
      fixture.detectChanges();
      expect(component["input"]()?.nativeElement).toBeTruthy();

      fixture.componentRef.setInput("searchLocationOptions", {
        hideSearch: true
      } as SearchLocationOptions);
      fixture.detectChanges();

      expect(component["input"]()).toBeUndefined();
    });

    it("stopt de suggestiesubscription bij vernietiging", () => {
      const suggestions = new Subject<PdokLocationApiSearchResponse | null>();
      pdokServiceSpy.searchOnTermChange.mockReturnValue(suggestions);
      const processSuggestionsResult = vi.spyOn(
        component,
        "processSuggestionsResult"
      );
      fixture.detectChanges();

      fixture.destroy();
      suggestions.next(null);

      expect(processSuggestionsResult).not.toHaveBeenCalled();
    });

    it("moet de pdok service configureren op basis van searchLocationOptions", () => {
      fixture.componentRef.setInput("searchLocationOptions", {
        minQueryLength: 4,
        numberOfSuggestions: 15,
        customCollections: [{ id: "a", version: 1, relevance: 1 }]
      } as SearchLocationOptions);
      fixture.detectChanges();
      expect(pdokServiceSpy.setMinQueryLength).toHaveBeenCalledWith(4);
      expect(pdokServiceSpy.setNumberOfSuggestions).toHaveBeenCalledWith(15);
      expect(pdokServiceSpy.setCustomCollections).toHaveBeenCalledWith([
        { id: "a", version: 1, relevance: 1 }
      ]);
    });

    it("moet gewijzigde service-opties opnieuw toepassen", () => {
      fixture.componentRef.setInput("searchLocationOptions", {
        numberOfSuggestions: 15,
        customCollections: [{ id: "a", version: 1, relevance: 0.5 }]
      });
      fixture.detectChanges();
      pdokServiceSpy.setNumberOfSuggestions.mockClear();
      pdokServiceSpy.setCustomCollections.mockClear();

      fixture.componentRef.setInput("searchLocationOptions", {
        numberOfSuggestions: 10,
        customCollections: [{ id: "b", version: 2, relevance: 1 }]
      });
      fixture.detectChanges();

      expect(pdokServiceSpy.setNumberOfSuggestions).toHaveBeenCalledWith(10);
      expect(pdokServiceSpy.setCustomCollections).toHaveBeenCalledWith([
        { id: "b", version: 2, relevance: 1 }
      ]);
    });

    it("moet een initiële zoekterm verwerken", () => {
      fixture.componentRef.setInput("searchLocationOptions", {
        initialSearchTerm: "Amsterdam"
      } as SearchLocationOptions);
      fixture.detectChanges();
      expect(component["inputValue"]()).toBe("Amsterdam");
    });
  });

  describe("Toetsenbord en Input", () => {
    it("moet de zoekterm wissen bij Escape", async () => {
      fixture.detectChanges();
      component["inputValue"].set("Utrecht");
      const event = new KeyboardEvent("keyup", { key: "Escape" });
      component.onInputUp(event);
      await Promise.resolve();
      expect(component["inputValue"]()).toBe("");
    });

    it("moet suggesties zoeken bij normale invoer", async () => {
      const spy = vi.spyOn(component["searchTerm$"], "next");
      const event = { target: { value: "Rotterdam" } } as any;
      component.onInputUp(event as KeyboardEvent);

      await Promise.resolve();

      expect(spy).toHaveBeenCalledWith("Rotterdam");
    });
  });

  describe("Suggesties verwerken", () => {
    it("moet showSuggestions op true zetten als er resultaten zijn", () => {
      const mockResponse = {
        numberReturned: 1,
        features: [mockFeature as any],
        links: [],
        timestamp: Date.now().toString(),
        type: "FeatureCollection"
      } as PdokLocationApiSearchResponse;
      component.processSuggestionsResult(mockResponse);
      expect(component["showSuggestions"]()).toBe(true);
      expect(component["suggestions"]().length).toBe(1);
    });

    it("moet noSuggestionsFound op true zetten als er 0 resultaten zijn", () => {
      const mockResponse = {
        numberReturned: 0,
        features: [],
        links: [],
        timestamp: Date.now().toString(),
        type: "FeatureCollection"
      };
      component.processSuggestionsResult(mockResponse);
      expect(component["noSuggestionsFound"]()).toBe(true);
    });
  });

  describe("Toegankelijkheid: aria-controls", () => {
    it("mag geen aria-controls attribuut hebben zolang de suggestielijst niet in de DOM staat", () => {
      fixture.detectChanges();

      const input: HTMLInputElement =
        fixture.nativeElement.querySelector("input");

      expect(input.hasAttribute("aria-controls")).toBe(false);
      expect(
        fixture.nativeElement.querySelector("ul[role='listbox']")
      ).toBeNull();
    });

    it("moet aria-controls verwijzen naar de daadwerkelijk gerenderde suggestielijst", () => {
      const mockResponse = {
        numberReturned: 1,
        features: [mockFeature as any],
        links: [],
        timestamp: Date.now().toString(),
        type: "FeatureCollection"
      } as PdokLocationApiSearchResponse;
      fixture.detectChanges();
      component.processSuggestionsResult(mockResponse);
      fixture.detectChanges();

      const input: HTMLInputElement =
        fixture.nativeElement.querySelector("input");
      const suggestionList: HTMLUListElement =
        fixture.nativeElement.querySelector("ul[role='listbox']");

      expect(suggestionList).toBeTruthy();
      expect(input.getAttribute("aria-controls")).toBe(suggestionList.id);
    });
  });

  describe("Accessibility: suggestion labels", () => {
    it("should reference the type only when it is rendered", async () => {
      const response: PdokLocationApiSearchResponse = {
        numberReturned: 2,
        links: [],
        timestamp: "",
        type: "FeatureCollection",
        features: [
          {
            id: "1",
            type: "Feature",
            bbox: [],
            geometry: {},
            properties: {
              collection_geometry_type: "point",
              collection_id: "adres",
              collection_version: 1,
              display_name: "Utrecht",
              highlight: "Utrecht",
              href: [],
              score: 1
            }
          },
          {
            id: "2",
            type: "Feature",
            bbox: [],
            geometry: {},
            properties: {
              collection_geometry_type: "point",
              collection_id: "",
              collection_version: 1,
              display_name: "Amsterdam",
              highlight: "Amsterdam",
              href: [],
              score: 1
            }
          }
        ]
      };
      await fixture.whenStable();
      component.processSuggestionsResult(response);
      await fixture.whenStable();

      const root: HTMLElement = fixture.nativeElement;
      const list = root.querySelector<HTMLUListElement>("ul[role='listbox']");
      expect(list).not.toBeNull();
      const listId = list?.id;
      const suggestions = root.querySelectorAll<HTMLLIElement>(
        "ul[role='listbox'] li[role='option']"
      );
      expect(suggestions).toHaveLength(2);
      expect(suggestions[0].getAttribute("aria-labelledby")).toBe(
        `${listId}-label-0 ${listId}-type-0`
      );
      expect(suggestions[0].querySelector(".collectionType")?.id).toBe(
        `${listId}-type-0`
      );
      expect(suggestions[1].getAttribute("aria-labelledby")).toBe(
        `${listId}-label-1`
      );
      expect(suggestions[1].querySelector(".collectionType")).toBeNull();

      fixture.componentRef.setInput("searchLocationOptions", {
        hideCollectionId: true
      });
      await fixture.whenStable();

      expect(suggestions[0].getAttribute("aria-labelledby")).toBe(
        `${listId}-label-0`
      );
      expect(suggestions[0].querySelector(".collectionType")).toBeNull();
    });
  });

  describe("Kaart Interactie (Zoom & Mark)", () => {
    it("moet zoomToExtent aanroepen als een resultaat een bbox heeft", async () => {
      const featureWithBbox = { ...mockFeature, bbox: [1, 2, 3, 4] } as any;
      fixture.componentRef.setInput("searchLocationOptions", {
        zoomToResult: true
      } as SearchLocationOptions);
      fixture.detectChanges();

      component["loadFormatType"] = vi.fn().mockResolvedValue({
        GEOJSON: "GEOJSON"
      });

      await component["processZoomToResult"](featureWithBbox);

      expect(mapServiceMock.zoomToExtent).toHaveBeenCalledWith(
        [1, 2, 3, 4],
        expect.any(Object)
      );
    });

    it("moet de highlight layer wissen bij clearSearchTerm", async () => {
      fixture.componentRef.setInput("searchLocationOptions", {
        markResult: true,
        mapIndex: "test-map"
      } as SearchLocationOptions);
      fixture.detectChanges();
      component.clearSearchTerm();
      await Promise.resolve();
      expect(connectServiceSpy.getMapService).toHaveBeenCalled();
      expect(mapServiceMock.clearHighlightLayer).toHaveBeenCalledWith(
        "test-map"
      );
      expect(component["inputValue"]()).toBe("");
    });
  });

  describe("Simulated map clicks", () => {
    it.each([
      {
        name: "coordinate array",
        feature: [150000, 450000],
        coordinates: [150000, 450000]
      },
      {
        name: "point",
        feature: { type: "Point", coordinates: [10, 20] },
        coordinates: [10, 20]
      },
      {
        name: "line string",
        feature: {
          type: "LineString",
          coordinates: [
            [1, 2],
            [3, 4]
          ]
        },
        coordinates: [1, 2]
      },
      {
        name: "polygon with a hole",
        feature: {
          type: "Polygon",
          coordinates: [
            [
              [0, 0],
              [10, 0],
              [10, 10],
              [0, 10],
              [0, 0]
            ],
            [
              [4, 4],
              [4, 6],
              [6, 6],
              [6, 4],
              [4, 4]
            ]
          ]
        },
        coordinates: [2, 5]
      }
    ])(
      "should simulate a click for a $name",
      async ({ feature, coordinates }) => {
        const map = {
          renderSync: vi.fn(),
          getPixelFromCoordinate: vi.fn().mockReturnValue([30, 40]),
          handleMapBrowserEvent: vi.fn()
        };
        mapServiceMock.getMap = vi.fn().mockReturnValue(map);
        fixture.componentRef.setInput("searchLocationOptions", {
          simulateClickOnMap: true,
          zoomToResult: true,
          mapIndex: "test-map"
        });
        fixture.detectChanges();

        await component["processSimulateClickOnMap"](
          Array.isArray(feature) ? feature : searchFeatureWithGeometry(feature)
        );

        expect(mapServiceMock.getMap).toHaveBeenCalledWith("test-map");
        expect(map.getPixelFromCoordinate).toHaveBeenCalledWith(coordinates);
        expect(map.handleMapBrowserEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            type: "singleclick",
            coordinate: coordinates,
            pixel: [30, 40]
          })
        );
      }
    );

    it.each([
      { simulateClickOnMap: false, zoomToResult: true },
      { simulateClickOnMap: true, zoomToResult: false },
      { simulateClickOnMap: true },
      {
        simulateClickOnMap: true,
        zoomToResult: true,
        viewerType: ViewerType.DRIE_D
      }
    ])(
      "should not connect to a map when the click or zoom is disabled or using a 3D viewer: %o",
      async (searchLocationOptions) => {
        fixture.componentRef.setInput(
          "searchLocationOptions",
          searchLocationOptions
        );
        fixture.detectChanges();

        await component["processSimulateClickOnMap"]([1, 2]);

        expect(connectServiceSpy.getMapService).not.toHaveBeenCalled();
      }
    );
  });

  describe("Foutafhandeling", () => {
    it("moet SEARCH_SUGGESTION_ERROR emitten bij een API fout", () => {
      let emittedEvent: SearchComponentEvent | undefined;
      component.events.subscribe((event) => (emittedEvent = event));
      const errorResponse = new HttpErrorResponse({
        status: 500,
        statusText: "Server Error"
      });

      component["processError"](
        errorResponse,
        SearchComponentEventTypes.SEARCH_SUGGESTION_ERROR
      );

      expect(emittedEvent).toEqual(
        expect.objectContaining({
          type: SearchComponentEventTypes.SEARCH_SUGGESTION_ERROR,
          message: expect.stringMatching("500")
        })
      );
    });
  });

  describe("Huidige Locatie", () => {
    it("moet de locatie-indicator laden tonen tijdens het ophalen", () => {
      locationServiceSpy.getLocationEventsObservable.mockReturnValue(
        new Subject()
      );
      locationServiceSpy.getGeolocationPositionErrorObservable.mockReturnValue(
        new Subject()
      );

      component.processCurrentLocation();
      expect(component["loadCurrentLocation"]()).toBe(true);
    });
  });
});
