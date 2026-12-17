import {
  ApplicationRef,
  createComponent,
  inject,
  Service
} from "@angular/core";
import { GgcGeojsonLayerComponent } from "../geojson-layer/ggc-geojson-layer.component";
import { GeojsonLayerOptions } from "../model/geojson-layer.model";
import { ImageLayerOptions } from "../model/image-layer.model";
import { GgcImageLayerComponent } from "../image-layer/ggc-image-layer.component";
import { VectorTileLayerOptions } from "../model/vector-tile-layer.model";
import { GgcVectorTileLayerComponent } from "../vector-tile-layer/ggc-vector-tile-layer.component";
import { WmsLayerOptions } from "../model/wms-layer.model";
import { WmtsLayerOptions } from "../model/wmts-layer.model";
import { GgcWmtsLayerComponent } from "../wmts-layer/ggc-wmts-layer.component";
import { GgcWmsLayerComponent } from "../wms-layer/ggc-wms-layer.component";
import {
  AbstractConfigurableLayerOptions,
  UrlParameter
} from "../model/abstract-layer.model";
import { GgcLayerBrtAchtergrondkaartComponent } from "../layer-brt-achtergrondkaart/ggc-layer-brt-achtergrondkaart.component";
import { Webservice } from "../model/webservice.model";
import BaseLayer from "ol/layer/Base";
import Layer from "ol/layer/Layer";
import { viewResolutionIsInLayerResolutionRange } from "../utils/viewResolutionIsInLayerResolutionRange";
import { forkJoin, Observable, of, Subject } from "rxjs";
import { catchError, map, take, tap } from "rxjs/operators";
import {
  DEFAULT_MAPINDEX,
  LayerChangedEvent,
  LayerChangedEventTrigger,
  LayerLegend,
  LegendAddedEvent,
  LegendRemovedEvent,
  Webservice2DType,
  Style,
  WebserviceInitialisedEvent
} from "@kadaster/ggc-models";
import { AbstractBaseLayer } from "../abstract-base-layer/abstract-base-layer.directive";
import { CoreMapService } from "../../map/service/core-map.service";
import { GgcCapabilitiesService } from "./ggc-capabilities.service";
import Feature from "ol/Feature";
import VectorLayer from "ol/layer/Vector";
/**
 * Centrale service voor het beheren van kaartlagen binnen GGC.
 *
 * Verantwoordelijkheden:
 * - Laden en configureren van webservices en lagen
 * - Dynamisch toevoegen/verwijderen van kaartlagen
 * - Synchroniseren van layer‑wijzigingen en legenda‑events
 * - Bieden van query‑API’s voor zichtbaarheid, status en metadata
 *
 * Deze service fungeert als orchestrator tussen:
 * - configuratie (Webservice / LayerOptions)
 * - OpenLayers Map
 * - UI‑componenten (legenda, toggles)
 */
@Service()
export class GgcLayerService {
  private readonly mapService = inject(CoreMapService);
  private readonly appRef = inject(ApplicationRef);
  private readonly capabilitiesService = inject(GgcCapabilitiesService);

  private readonly layerChangedSubject: Subject<LayerChangedEvent> =
    new Subject();
  private readonly legendAddedSubject: Subject<LegendAddedEvent> =
    new Subject();
  private readonly legendRemovedSubject: Subject<LegendRemovedEvent> =
    new Subject();
  private readonly webserviceInitialisedSubject: Subject<WebserviceInitialisedEvent> =
    new Subject();
  private readonly mapConfigurations: Map<string, Webservice[]> = new Map();
  private readonly initialisedWebservices = new Map<
    string,
    WebserviceInitialisedEvent[]
  >();

  private readonly mapLayerComponents: Map<string, AbstractBaseLayer<any>> =
    new Map();

  /**
   * Initialiseert de service en luistert naar
   * layer changes vanuit de GgcMapService.
   */
  constructor() {
    this.mapService
      .getLayerChangedObservable()
      .subscribe((event: LayerChangedEvent) => {
        this.emitLayerChanged(
          event.layerId,
          event.mapIndex,
          event.eventTrigger
        );
      });
  }

  /**
   * Observable voor layer change events.
   * Emits een event als een layer geïnitialiseerd is, is toegevoegd aan de kaart of is weggehaald uit de kaart.
   * Ook het laden van GeoJSON-features en fouten daarbij worden gemeld.
   * Identiek aan de getLayerChangedObservable in GgcMapService.
   */
  getLayerChangedObservable(): Observable<LayerChangedEvent> {
    return this.layerChangedSubject.asObservable();
  }

  /**
   * Observable die wordt getriggerd
   * wanneer een legenda wordt toegevoegd.
   */
  getLegendAddedObservable(): Observable<LegendAddedEvent> {
    return this.legendAddedSubject.asObservable();
  }

  /**
   * Observable die wordt getriggerd
   * wanneer een legenda wordt verwijderd.
   */
  getLegendRemovedObservable(): Observable<LegendRemovedEvent> {
    return this.legendRemovedSubject.asObservable();
  }

  getWebserviceInitialisedObservable(): Observable<WebserviceInitialisedEvent> {
    return this.webserviceInitialisedSubject.asObservable();
  }

  /** Geeft de initialisatie-events van de huidige kaartconfiguratie terug. */
  getInitialisedWebservices(mapIndex: string): WebserviceInitialisedEvent[] {
    return (this.initialisedWebservices.get(mapIndex) ?? []).map((event) => ({
      ...event,
      layerIds: [...event.layerIds]
    }));
  }

  /**
   * Geeft alle actieve legenda‑items terug voor de opgegeven kaart.
   */
  getCurrentActiveLegends(mapIndex: string): LayerLegend[] {
    const result: LayerLegend[] = [];
    const services = this.mapConfigurations.get(mapIndex) ?? [];
    services.forEach((service) => {
      (service.layers ?? []).forEach((layer) => {
        const layerId = layer.layerId;
        if (layerId && this.isVisible(layerId, mapIndex)) {
          result.push(this.buildLayerLegend(layerId, mapIndex));
        }
      });
    });
    return result;
  }

  /**
   * Laadt een lijst van webservices
   * en voegt hun zichtbare lagen toe aan de kaart.
   */
  loadWebservices(services: Webservice[], mapIndex: string) {
    this.removeCurrentLayers(mapIndex);
    this.mapConfigurations.set(mapIndex, services);
    this.initialisedWebservices.set(mapIndex, []);
    for (const service of services) {
      this.loadWebservice(service, mapIndex);
    }
  }

  /**
   * Voegt een BRT achtergrondkaart toe aan de kaart.
   */
  addBrtAchtergrondkaartLayer(
    layerOptions: AbstractConfigurableLayerOptions
  ): string | undefined {
    if (layerOptions.mapIndex) {
      if (!layerOptions.layerId) {
        //default layerId
        layerOptions.layerId = "brt-achtergrondkaart";
      }
      const componentRef = createComponent(
        GgcLayerBrtAchtergrondkaartComponent,
        {
          environmentInjector: this.appRef.injector
        }
      );
      componentRef.instance.mapIndex.set(layerOptions.mapIndex);
      componentRef.instance.ngOnInit();
      componentRef.instance["olLayer"].set(
        "ggc-layer-id",
        layerOptions.layerId
      );
      this.addLayerComponentToMapLayerComponents(
        componentRef.instance,
        layerOptions.mapIndex,
        layerOptions.layerId
      );
      return layerOptions.layerId;
    }
  }

  /**
   * Voegt een laag toe aan de kaart op basis van het webservice‑type.
   * Wanneer useCapabilities true is, worden de layerOptions eerst aangevuld
   * vanuit de capabilities en wordt de laag pas daarna toegevoegd. De layerId
   * wordt dan direct teruggegeven en gegenereerd als deze ontbreekt.
   */
  addLayer(
    layerOptions: AbstractConfigurableLayerOptions,
    webserviceType: Webservice2DType
  ): string | undefined {
    if (
      layerOptions.persistent === true &&
      layerOptions.layerId &&
      layerOptions.mapIndex
    ) {
      const layer = this.mapService.getLayer(
        layerOptions.layerId,
        layerOptions.mapIndex
      );
      if (layer) {
        layer.setVisible(true);
        this.getLayerComponent(
          layerOptions.mapIndex,
          layerOptions.layerId
        )?.enable();
        this.emitLayerChanged(
          layerOptions.layerId,
          layerOptions.mapIndex ?? DEFAULT_MAPINDEX,
          LayerChangedEventTrigger.LAYER_ADDED
        );
        return layerOptions.layerId;
      }
    }

    if (layerOptions.useCapabilities === true) {
      layerOptions.layerId ??= crypto.randomUUID();
    }
    let layerId = layerOptions.layerId;
    this.applyCapabilitiesOnLayerOptions(
      layerOptions,
      webserviceType
    ).subscribe((capabilitiesLayerOptions) => {
      const updatedLayerOptions = this.setLayerOptionsDefaults(
        capabilitiesLayerOptions
      );
      layerId =
        this.addLayerForWebserviceType(updatedLayerOptions, webserviceType) ??
        layerId;
    });
    return layerId;
  }

  /**
   * Voegt een geojson laag toe aan de kaart.
   */
  addGeojsonLayer(layerOptions: GeojsonLayerOptions): string | undefined {
    if (layerOptions.mapIndex) {
      const componentRef = createComponent(GgcGeojsonLayerComponent, {
        environmentInjector: this.appRef.injector
      });
      componentRef.instance.options.set(layerOptions);
      componentRef.instance.ngOnInit();
      this.addLayerComponentToMapLayerComponents(
        componentRef.instance,
        layerOptions.mapIndex,
        componentRef.instance.options()?.layerId
      );
      return componentRef.instance.options()?.layerId;
    }
  }

  /**
   * Voegt een image laag toe aan de kaart.
   */
  addImageLayer(layerOptions: ImageLayerOptions): string | undefined {
    if (layerOptions.mapIndex) {
      const componentRef = createComponent(GgcImageLayerComponent, {
        environmentInjector: this.appRef.injector
      });
      componentRef.instance.options.set(layerOptions);
      componentRef.instance.ngOnInit();
      this.addLayerComponentToMapLayerComponents(
        componentRef.instance,
        layerOptions.mapIndex,
        componentRef.instance.options()!.layerId
      );
      return componentRef.instance.options()!.layerId;
    }
  }

  /**
   * Voegt een vector tile laag toe aan de kaart.
   */
  addVectorTileLayer(layerOptions: VectorTileLayerOptions): string | undefined {
    if (layerOptions.mapIndex) {
      const componentRef = createComponent(GgcVectorTileLayerComponent, {
        environmentInjector: this.appRef.injector
      });
      componentRef.instance.options.set(layerOptions);
      componentRef.instance.ngOnInit();
      this.addLayerComponentToMapLayerComponents(
        componentRef.instance,
        layerOptions.mapIndex,
        componentRef.instance.options()?.layerId
      );
      return componentRef.instance.options()?.layerId;
    }
  }

  /**
   * Voegt een wms laag toe aan de kaart.
   */
  addWmsLayer(layerOptions: WmsLayerOptions): string | undefined {
    if (layerOptions.mapIndex) {
      const componentRef = createComponent(GgcWmsLayerComponent, {
        environmentInjector: this.appRef.injector
      });
      componentRef.instance.options.set(layerOptions);
      componentRef.instance.ngOnInit();
      this.addLayerComponentToMapLayerComponents(
        componentRef.instance,
        layerOptions.mapIndex,
        componentRef.instance.options()?.layerId
      );
      return componentRef.instance.options()?.layerId;
    }
  }

  /**
   * Voegt een wmts laag toe aan de kaart.
   */
  addWmtsLayer(layerOptions: WmtsLayerOptions): string | undefined {
    if (layerOptions.mapIndex) {
      const componentRef = createComponent(GgcWmtsLayerComponent, {
        environmentInjector: this.appRef.injector
      });
      componentRef.instance.options.set(layerOptions);
      componentRef.instance.ngOnInit();
      this.addLayerComponentToMapLayerComponents(
        componentRef.instance,
        layerOptions.mapIndex,
        componentRef.instance.options()?.layerId
      );
      return componentRef.instance.options()?.layerId;
    }
  }

  /**
   * Verwijdert een laag van de kaart en triggert een layer removed event.
   * Als er een selectie actief is in de SelectionService, wordt deze ook leeggehaald.
   */
  removeLayer(mapIndex: string, layerId: string) {
    const layer = this.mapService.getLayer(layerId, mapIndex);
    if (layer) {
      if (layer.get("persistent") === true) {
        layer.setVisible(false);
      } else {
        this.mapService.getMap(mapIndex).removeLayer(layer);
      }
      this.getLayerComponent(mapIndex, layerId)?.disable();
      // the layer service will automatically react on this event
      this.mapService.emitLayerChangedEvent(
        layerId,
        mapIndex,
        LayerChangedEventTrigger.LAYER_REMOVED
      );
    }
  }

  /**
   * Reload the provided layer; it will remove and add the layer.
   * Useful if there are known changes in the data of the url.
   * Note: a persistent layer cannot be reloaded
   * @param layerId The layerId to reload
   * @param mapIndex The mapIndex of the layer
   */
  reloadLayer(layerId: string, mapIndex = DEFAULT_MAPINDEX) {
    this.removeLayer(mapIndex, layerId);
    this.addLayerFromMapConfig(layerId, mapIndex);
  }

  /**
   * Vraagt een laag op van de kaart.
   */
  getLayer(
    layerId: string,
    mapIndex = DEFAULT_MAPINDEX
  ): BaseLayer | undefined {
    return this.mapService.getLayer(layerId, mapIndex);
  }

  /**
   * Geeft de titel van een laag terug op basis van de configuratie.
   */
  getTitle(layerId: string, mapIndex = DEFAULT_MAPINDEX): string | undefined {
    return this.getLayerConfig(layerId, mapIndex)?.title;
  }

  /**
   * Geeft de legenda‑index van een laag terug.
   *
   * De legenda‑index bepaalt de volgorde waarin legenda‑items
   * worden weergegeven in de gebruikersinterface.
   */
  getLegendIndex(
    layerId: string,
    mapIndex = DEFAULT_MAPINDEX
  ): number | undefined {
    return this.getLayerConfig(layerId, mapIndex)?.legendIndex;
  }

  /**
   * Controleert of een laag zichtbaar is.
   */
  isVisible(layerId: string, mapIndex = DEFAULT_MAPINDEX): boolean {
    return this.mapService.getLayer(layerId, mapIndex)?.getVisible() ?? false;
  }

  /**
   * Wisselt de zichtbaarheid van een laag.
   */
  toggleVisibility(layerId: string, mapIndex = DEFAULT_MAPINDEX): boolean {
    if (this.isVisible(layerId, mapIndex)) {
      this.removeLayer(mapIndex, layerId);
    } else {
      this.addLayerFromMapConfig(layerId, mapIndex);
    }
    return this.isVisible(layerId, mapIndex);
  }

  /**
   * Bepaalt of een laag momenteel *enabled* is op basis van resolutie.
   *
   * Een laag wordt als enabled beschouwd wanneer de huidige kaartresolutie
   * binnen de minimale en maximale resolutiegrenzen van de laag valt.
   *
   * De resolutiegrenzen worden:
   * - bij voorkeur gehaald uit de actieve OpenLayers layer
   * - anders uit de laagconfiguratie
   */
  getEnabled(layerId: string, mapIndex = DEFAULT_MAPINDEX) {
    let minResolution;
    let maxResolution;
    const layer = this.getLayer(layerId, mapIndex);

    if (layer) {
      minResolution = layer.getMinResolution();
      maxResolution = layer.getMaxResolution();
    } else {
      const layerConfig = this.getLayerConfig(layerId, mapIndex);

      if (!layerConfig) {
        return undefined;
      }

      minResolution = layerConfig.minResolution ?? 0;
      maxResolution = layerConfig.maxResolution ?? Infinity;
    }
    const viewResolution = this.mapService
      .getMap(mapIndex)
      .getView()
      .getResolution();
    if (viewResolution) {
      return viewResolutionIsInLayerResolutionRange(
        viewResolution,
        minResolution,
        maxResolution
      );
    } else {
      return undefined;
    }
  }

  /**
   * Bepaalt of een laag momenteel *visible* en *enabled* is op basis van zichtbaarheid van een laag en resolutie.
   */

  isVisibleAndEnabled(layerId: string, mapIndex = DEFAULT_MAPINDEX) {
    return (
      this.isVisible(layerId, mapIndex) && this.getEnabled(layerId, mapIndex)
    );
  }

  /**
   * Zet de zichtbaarheid van meerdere lagen tegelijkertijd.
   *
   * Per laag wordt gecontroleerd of:
   * - deze toegevoegd moet worden (visible = true)
   * - of verwijderd moet worden (visible = false)
   *
   * De methode is idempotent: er worden geen dubbele add/remove acties uitgevoerd.
   */
  setVisibilityLayers(
    layerIds: string[],
    visible: boolean,
    mapIndex = DEFAULT_MAPINDEX
  ): void {
    layerIds
      .filter((layerId: string) => layerId !== undefined)
      .forEach((layerId: string) => {
        if (visible && !this.isVisible(layerId, mapIndex)) {
          this.addLayerFromMapConfig(layerId, mapIndex);
        } else if (!visible && this.isVisible(layerId, mapIndex)) {
          this.removeLayer(mapIndex, layerId);
        }
      });
  }

  /**
   * Geeft het webservice‑type van een laag terug.
   *
   * Het type wordt bepaald aan de hand van de configuratie
   * van de webservice waarin de laag is gedefinieerd.
   */
  getTypeOfLayer(
    layerId: string,
    mapIndex: string
  ): Webservice2DType | undefined {
    return this.mapConfigurations.get(mapIndex)?.find((service) => {
      return service.layers?.some((layer) => {
        return layer.layerId === layerId;
      });
    })?.type;
  }

  /**
   * Haalt de complete configuratie van een mapIndex op.
   *
   * De configuratie bevat metadata zoals:
   * - titel
   * - legendainformatie
   * - resolutie‑instellingen
   */
  getLayerConfigs(
    mapIndex: string = DEFAULT_MAPINDEX
  ): Webservice[] | undefined {
    return this.mapConfigurations.get(mapIndex);
  }

  /**
   * Haalt de configuratie van een laag op.
   *
   * De configuratie bevat metadata zoals:
   * - titel
   * - legendainformatie
   * - resolutie‑instellingen
   */
  getLayerConfig(
    layerId: string,
    mapIndex: string = DEFAULT_MAPINDEX
  ): AbstractConfigurableLayerOptions | undefined {
    return this.mapConfigurations
      .get(mapIndex)
      ?.flatMap((service) => service.layers)
      .find((layer) => layer?.layerId === layerId);
  }

  getStyles(layerId: string, mapIndex: string = DEFAULT_MAPINDEX): Style[] {
    const layerConfig = this.getLayerConfig(layerId, mapIndex);
    return layerConfig?.styles ?? [];
  }

  getActiveStyle(
    layerId: string,
    mapIndex: string = DEFAULT_MAPINDEX
  ): Style | undefined {
    const layerConfig = this.getLayerConfig(layerId, mapIndex);
    if (!layerConfig?.activeStyle) {
      return undefined;
    }
    return this.findStyleOfLayer(layerConfig.activeStyle, layerId, mapIndex);
  }

  setActiveStyle(
    styleName: string,
    layerId: string,
    mapIndex: string = DEFAULT_MAPINDEX
  ) {
    const layerConfig = this.getLayerConfig(layerId, mapIndex);
    if (!layerConfig) {
      return;
    }
    layerConfig.activeStyle = styleName;
    const layerComponent = this.getLayerComponent(mapIndex, layerId);
    if (layerComponent) {
      layerComponent.setActiveStyle(styleName);
    }
    const activeStyle = this.findStyleOfLayer(styleName, layerId, mapIndex);
    if (activeStyle) {
      this.updateStyleLegend(activeStyle, layerId, mapIndex);
    }
  }

  /**
   * Vervangt de volledige lijst URL-parameters van een GeoJSON-laag.
   * De basis-URL blijft ongewijzigd en de bestaande laag wordt opnieuw geladen.
   * Een lege lijst verwijdert de dynamische parameters.
   *
   * @param urlParameters - De volledige nieuwe lijst met queryparameters.
   * @param layerId - De identifier van de laag.
   * @param mapIndex - De kaart waarop de laag staat; standaard DEFAULT_MAPINDEX.
   */
  setUrlParameters(
    urlParameters: UrlParameter[],
    layerId: string,
    mapIndex: string = DEFAULT_MAPINDEX
  ): void {
    this.getLayerComponent(mapIndex, layerId)?.setUrlParameters(urlParameters);

    if (this.getTypeOfLayer(layerId, mapIndex) === Webservice2DType.GEOJSON) {
      const geojsonLayerOptions: Partial<GeojsonLayerOptions> = {
        urlParameters
      };
      this.updateMapConfigLayer(geojsonLayerOptions, layerId, mapIndex);
    }
  }

  /**
   * Voegt features toe aan een bestaande GeoJSON-laag.
   * Voor andere laagtypen gebeurt er niets.
   *
   * @param features - De toe te voegen OpenLayers-features.
   * @param layerId - De identifier van de laag.
   * @param mapIndex - De kaart waarop de laag staat; standaard DEFAULT_MAPINDEX.
   * */
  addFeaturesToGeoJsonLayer(
    features: Feature[],
    layerId: string,
    mapIndex: string = DEFAULT_MAPINDEX
  ): void {
    if (this.getTypeOfLayer(layerId, mapIndex) === Webservice2DType.GEOJSON) {
      const layer = this.getLayer(layerId, mapIndex) as VectorLayer;
      layer.getSource()!.addFeatures(features);
    }
  }

  /**
   * Overschrijft de features van een laag.
   * Hiermee kan je dus ook alle features verwijderen met bv een lege lijst
   *
   * @param features - De nieuwe lijst met OpenLayers-features of lege lijst.
   * @param layerId - De identifier van de laag.
   * @param mapIndex - De kaart waarop de laag staat; standaard DEFAULT_MAPINDEX.
   */
  setFeaturesInGeoJsonLayer(
    features: Feature[],
    layerId: string,
    mapIndex: string = DEFAULT_MAPINDEX
  ): void {
    if (this.getTypeOfLayer(layerId, mapIndex) === Webservice2DType.GEOJSON) {
      const layer = this.getLayer(layerId, mapIndex) as VectorLayer;
      if (layer && layer.getSource()) {
        layer.getSource()!.clear();
        layer.getSource()!.addFeatures(features);
      }
    }
  }

  /**
   * Voegt de laag toe met de component die bij het webservice‑type hoort.
   */
  private addLayerForWebserviceType(
    layerOptions: AbstractConfigurableLayerOptions,
    webserviceType: Webservice2DType
  ): string | undefined {
    switch (webserviceType) {
      case Webservice2DType.GEOJSON:
        return this.addGeojsonLayer(layerOptions);
      case Webservice2DType.IMAGE:
        return this.addImageLayer(layerOptions);
      case Webservice2DType.VECTOR:
        return this.addVectorTileLayer(layerOptions);
      case Webservice2DType.WMS:
        return this.addWmsLayer(layerOptions);
      case Webservice2DType.WMTS:
        return this.addWmtsLayer(layerOptions);
      default:
        return undefined;
    }
  }

  /**
   * Initialiseert lagen van één webservice en voegt deze toe aan de kaart
   */
  private loadWebservice(service: Webservice, mapIndex: string) {
    if (!service.layers?.length) {
      this.initialiseService(service).subscribe((updatedService) => {
        this.initialiseAndEmitWebservice(updatedService, service, mapIndex);
      });
    } else {
      this.initialiseAndEmitWebservice(service, service, mapIndex);
    }
  }

  private initialiseAndEmitWebservice(
    updatedService: Webservice,
    configuredService: Webservice,
    mapIndex: string
  ): void {
    this.initialiseLayers(updatedService, mapIndex).subscribe(() => {
      const event: WebserviceInitialisedEvent = {
        mapIndex: mapIndex,
        layerIds: (updatedService.layers ?? []).map(
          (layer) => layer.layerId || ""
        ),
        serviceId: updatedService.serviceId
      };
      if (this.mapConfigurations.get(mapIndex)?.includes(configuredService)) {
        this.initialisedWebservices.get(mapIndex)?.push({
          ...event,
          layerIds: [...event.layerIds]
        });
      }
      this.webserviceInitialisedSubject.next(event);
    });
  }

  private initialiseLayers(service: Webservice, mapIndex: string) {
    service.layers = service.layers?.map((layerOptions) => ({
      ...layerOptions,
      url: service.url,
      customHeaders: service.customHeaders,
      mapIndex: mapIndex
    }));
    const layerInitialisations = service.layers?.map((layerOptions) =>
      this.initialiseLayer(layerOptions, service.type, mapIndex)
    );
    return layerInitialisations?.length
      ? forkJoin(layerInitialisations)
      : of([]);
  }

  private initialiseService(service: Webservice) {
    return this.capabilitiesService
      .mapCapabilitiesOnWebservice(service, service.type)
      .pipe(
        map((updatedService) => {
          return updatedService;
        }),
        catchError(() => of(service))
      );
  }

  /**
   * Initialiseert een laag. Wanneer useCapabilities true is, worden eerst de
   * layerOptions aangevuld vanuit de capabilities. De layerOptions worden in-place
   * bijgewerkt, zodat de kaartconfiguratie naar hetzelfde object blijft verwijzen.
   */
  private initialiseLayer(
    layerOptions: AbstractConfigurableLayerOptions,
    layerType: Webservice2DType,
    mapIndex: string = DEFAULT_MAPINDEX
  ) {
    if (
      !layerOptions.useCapabilities &&
      (layerOptions.includeStyles || layerOptions.excludeStyles)
    ) {
      console.error(
        `Warning: Layer ${layerOptions.layerId} has includeStyles or excludeStyles
        set but useCapabilities is false or undefined. Styles will not be filtered.`
      );
      return of(layerOptions);
    }
    return this.applyCapabilitiesOnLayerOptions(layerOptions, layerType).pipe(
      take(1),
      tap(() => {
        const updatedLayerOptions = this.setLayerOptionsDefaults(layerOptions);

        this.updateMapConfigLayer(
          updatedLayerOptions,
          updatedLayerOptions.layerId,
          mapIndex
        );

        if (updatedLayerOptions.layerId) {
          this.emitLayerChanged(
            updatedLayerOptions.layerId,
            mapIndex,
            LayerChangedEventTrigger.LAYER_INITIALIZED
          );
        }

        if (updatedLayerOptions.visible || updatedLayerOptions.persistent) {
          this.addLayer(updatedLayerOptions, layerType);
        }
      })
    );
  }

  /**
   * Vult de layerOptions aan vanuit de capabilities wanneer useCapabilities true is
   * en zet useCapabilities daarna op false. Bij een fout wordt doorgegaan met de
   * ongewijzigde layerOptions, zodat een volgende load het opnieuw probeert.
   */
  private applyCapabilitiesOnLayerOptions(
    layerOptions: AbstractConfigurableLayerOptions,
    layerType: Webservice2DType
  ): Observable<AbstractConfigurableLayerOptions> {
    if (layerOptions.useCapabilities !== true) {
      return of(layerOptions);
    }
    return this.capabilitiesService
      .mapCapabilitiesOnLayerOptions(layerOptions, layerType)
      .pipe(
        map((capabilitiesLayerOptions) =>
          Object.assign(layerOptions, capabilitiesLayerOptions, {
            useCapabilities: false
          })
        ),
        catchError(() => of(layerOptions))
      );
  }

  private setLayerOptionsDefaults(
    layerOptions: AbstractConfigurableLayerOptions
  ): AbstractConfigurableLayerOptions {
    const activeStyleName =
      layerOptions.activeStyle ?? layerOptions.styles?.[0]?.name;
    const activeStyleLegend = activeStyleName
      ? this.findStyleInStyles(activeStyleName, layerOptions.styles ?? [])
          ?.legend
      : undefined;

    layerOptions.activeStyle = activeStyleName;
    layerOptions.visible = layerOptions.visible ?? true;
    layerOptions.activeLegend = layerOptions.activeLegend ?? activeStyleLegend;

    return layerOptions;
  }

  private updateMapConfigLayer(
    layerOptions: Partial<AbstractConfigurableLayerOptions>,
    layerId: string | undefined = layerOptions.layerId,
    mapIndex: string = DEFAULT_MAPINDEX
  ): AbstractConfigurableLayerOptions | undefined {
    const targetLayerId = layerId ?? layerOptions.layerId;
    if (!targetLayerId) {
      return undefined;
    }

    const matchingLayer = this.mapConfigurations
      .get(mapIndex)
      ?.flatMap((service) => service.layers)
      .find((layer) => layer?.layerId === targetLayerId);

    if (!matchingLayer) {
      return undefined;
    }

    Object.assign(matchingLayer, layerOptions);
    return matchingLayer;
  }

  private removeCurrentLayers(mapIndex: string) {
    const configuration = this.mapConfigurations.get(mapIndex);
    if (configuration) {
      configuration.forEach((service) => {
        (service.layers ?? []).forEach((layer) => {
          if (layer.layerId) {
            this.removeLayer(mapIndex, layer.layerId);
          }
        });
      });
    }
  }

  private findStyleOfLayer(
    styleName: string,
    layerId: string,
    mapIndex: string = DEFAULT_MAPINDEX
  ): Style | undefined {
    const layerConfig = this.getLayerConfig(layerId, mapIndex);
    return this.findStyleInStyles(styleName, layerConfig?.styles ?? []);
  }

  private findStyleInStyles(
    styleName: string,
    styles: Style[]
  ): Style | undefined {
    return styles.find((style) => style.name === styleName);
  }

  private updateStyleLegend(
    activeStyle: Style,
    layerId: string,
    mapIndex: string
  ) {
    const layerConfig = this.getLayerConfig(layerId, mapIndex);
    if (layerConfig) {
      layerConfig.activeLegend = activeStyle.legend;
      this.emitLegendRemovedEvent(layerId, mapIndex);
      this.emitLegendAddedEvent(layerId, mapIndex);
    }
  }

  /**
   * Emit een event dat aangeeft dat een legenda is toegevoegd.
   */
  private emitLegendAddedEvent(layerId: string, mapIndex: string) {
    this.legendAddedSubject.next({
      mapIndex: mapIndex,
      legend: this.buildLayerLegend(layerId, mapIndex)
    });
  }

  /**
   * Bouwt een legenda‑object op basis van de actuele laagstatus.
   *
   * Het resultaat combineert configuratie‑informatie
   * met runtime‑status (enabled / zichtbaar).
   */
  private buildLayerLegend(layerId: string, mapIndex: string): LayerLegend {
    return {
      layerId: layerId,
      legend: this.getLayerConfig(layerId, mapIndex)?.activeLegend,
      serviceTitle: this.getServiceTitleOfLayer(layerId, mapIndex),
      layerTitle: this.getTitle(layerId, mapIndex),
      layerEnabled: this.getEnabled(layerId, mapIndex),
      legendIndex: this.getLegendIndex(layerId, mapIndex)
    };
  }

  /**
   * Geeft de titel terug van de webservice waartoe een laag behoort.
   */
  private getServiceTitleOfLayer(
    layerId: string,
    mapIndex: string
  ): string | undefined {
    return this.mapConfigurations.get(mapIndex)?.find((service) => {
      return service.layers?.some((layer) => {
        return layer.layerId === layerId;
      });
    })?.title;
  }

  /**
   * Emit een event dat aangeeft dat een legenda is verwijderd.
   */
  private emitLegendRemovedEvent(layerId: string, mapIndex: string) {
    this.legendRemovedSubject.next({
      mapIndex: mapIndex,
      layerId: layerId
    });
  }

  /**
   * Voegt een laag toe op basis van de kaartconfiguratie.
   *
   * Wordt gebruikt bij:
   * - togglen van zichtbaarheid
   * - batch‑operaties
   */
  private addLayerFromMapConfig(layerId: string, mapIndex: string) {
    const layerOptions = this.getLayerConfig(layerId, mapIndex);
    const layerType = this.getTypeOfLayer(layerId, mapIndex);
    if (!layerOptions || !layerType) {
      return;
    }
    this.addLayer(layerOptions, layerType);
  }

  /**
   * Emit een layer changed event
   * en synchroniseert legenda‑events.
   */
  private emitLayerChanged(
    layerId: string,
    mapIndex: string,
    eventTrigger: LayerChangedEventTrigger
  ) {
    this.layerChangedSubject.next({ layerId, mapIndex, eventTrigger });
    if (eventTrigger == LayerChangedEventTrigger.LAYER_ADDED) {
      this.emitLegendAddedEvent(layerId, mapIndex);
    } else if (eventTrigger == LayerChangedEventTrigger.LAYER_REMOVED) {
      this.emitLegendRemovedEvent(layerId, mapIndex);
    }
  }

  private addLayerComponentToMapLayerComponents(
    layerComponent: AbstractBaseLayer<Layer>,
    mapIndex: string,
    layerId: string | undefined
  ) {
    this.mapLayerComponents.set(
      this.buildLayerComponentKey(mapIndex, layerId ?? ""),
      layerComponent
    );
  }

  private getLayerComponent(
    mapIndex: string,
    layerId: string
  ): AbstractBaseLayer<Layer> | undefined {
    return this.mapLayerComponents.get(
      this.buildLayerComponentKey(mapIndex, layerId)
    );
  }

  /**
   * Bouwt een unieke key voor het opslaan van layer componenten
   * op basis van mapIndex en layerId.
   */
  private buildLayerComponentKey(mapIndex: string, layerId: string): string {
    return `${mapIndex}:${layerId}`;
  }
}
