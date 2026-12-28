import { LegendType, Style } from "@kadaster/ggc-models";

/**
 * Een naam en waarde van een URL-queryparameter.
 */
export interface UrlParameter {
  /** De naam van de parameter. */
  parameterName: string;
  /** De waarde van de parameter. */
  parameterValue: string;
}

/**
 * Basale laagopties die gebruikt worden om een laag aan een specifieke kaart te koppelen.
 */
export interface AbstractBaseLayerOptions {
  /**
   * De naam van de kaart waarop de laag moet worden toegevoegd.
   */
  mapIndex?: string;
  /**
   * Optioneel: Een unieke identifier voor deze layer.
   * Kan gebruikt worden om via MapService.getLayer() de laag te verkrijgen.
   */
  layerId?: string;

  /**
   * Optioneel: de weergavenaam van de kaartlaag.
   * Kan worden opgehaald via de capabilities service, zie useCapabilities.
   */
  title?: string;

  /**
   * Optioneel: wanneer true, dan is de kaartlaag initieel zichtbaar op de kaart.
   */
  visible?: boolean;

  /**
   * Optioneel: wanneer true, dan wordt deze layer niet meer verwijderd als deze wordt uitgezet met de dataset-tree,
   * maar wordt de laag onzichtbaar gemaakt, waardoor deze intern wel blijft bestaan.
   * Met deze optie worden bijvoorbeeld features die op een later moment handmatig zijn toegevoegd ook bewaard op de laag als deze wordt uitgezet.
   */
  persistent?: boolean;
}

/**
 * Uitgebreide configuratieopties voor een laag.
 * Breidt AbstractBaseLayerOptions uit.
 */
export interface AbstractConfigurableLayerOptions extends AbstractBaseLayerOptions {
  /**
   * Optioneel: Instellen van de naam van de kaartlaag. Deze naam wordt ook meegegeven
   * in de events vanuit de kaartlaag, zodat herkend kan worden welke kaartlaag
   * het event heeft gegooid.
   */
  layerName?: string;

  /**
   * Optioneel: Instellen van de minimale resolutie waarbij de kaartlaag zichtbaar is
   * en er op de beschikbare featureInfo kan worden geklikt.
   * Kan worden opgehaald via de capabilities service, zie useCapabilities.
   */
  minResolution?: number;

  /**
   * Optioneel: Instellen van de maximale resolutie waarbij de kaartlaag zichtbaar is
   * en er op de beschikbare featureInfo kan worden geklikt.
   * Kan worden opgehaald via de capabilities service, zie useCapabilities.
   */
  maxResolution?: number;

  /**
   * Optioneel: Instellen van het minimale zoomniveau waarbij de kaartlaag zichtbaar is.
   * Wordt overschreven door maxResolution als deze is opgegeven.
   */
  minZoomLevel?: number;

  /**
   * Optioneel: Instellen van het maximale zoomniveau waarbij de kaartlaag zichtbaar is.
   * Wordt overschreven door minResolution als deze is opgegeven.
   */
  maxZoomLevel?: number;

  /**
   * Optioneel: Instellen van de z-index voor de volgorde waarin de layer in de kaart
   * weergegeven wordt. Wanneer er meerdere layers zijn met dezelfde z-index, is de
   * volgorde waarin de layer aan de kaart is toegevoegd bepalend. Wanneer er geen
   * z-index is ingesteld, krijgt deze de default waarde 0.
   * Niet beschikbaar voor de ggc-layer-brt-achtergrondkaart.
   */
  zIndex?: number;

  /**
   * Optioneel: Tekst die kan worden meegegeven aan de kaartlaag waarin bijvoorbeeld
   * copyright wordt verleend. Deze tekst wordt onderin de kaart in open-klapbare info
   * dialoog weergeven. Wanneer de attributions bij meerdere kaartlagen is ingesteld,
   * worden deze naast elkaar getoond in de dialoog. Wanneer bij verschillende
   * kaartlagen dezelfde tekst is ingesteld, wordt deze eenmaal weergegeven in de dialoog.
   */
  attributions?: string;

  /**
   * URL voor het invoeren van de WMS / WMTS / GeoJSON / Vector Tile / Image url.
   */
  url?: string;

  /**
   * Optioneel: extra http headers zoals bijvoorbeeld een API-key
   * bij het opvragen van een webservice.
   * Werkt momenteel alleen voor geojson.
   */
  customHeaders?: [string, string][];

  /**
   * Optioneel: Het legenda object voor deze laag.
   * Mocht de style wisselen van de laag, dan wordt activeLegend automatisch aangepast aan de actieve style, mocht hier een legenda voor zijn.
   */
  activeLegend?: LegendType;

  /**
   * Optioneel: De legendIndex bepaalt de volgorde waarin de legenda in het
   * legendcomponent getoond wordt.
   */
  legendIndex?: number;

  /**
   * Optioneel: de opacity van de kaartlaag
   */
  opacity?: number;

  /**
   * Optioneel: De mogelijke styles van deze laag. Dit wordt momenteel alleen gesupport voor WMS, WMTS en vector tile layers.
   * Kan worden opgehaald via de capabilities service, zie useCapabilities.
   */
  styles?: Style[];

  /**
   * Optioneel: alleen styles met deze exacte, hoofdlettergevoelige namen uit de
   * capabilities opnemen bij gebruik van useCapabilities. Een lege lijst beperkt
   * niets. Heeft voorrang op excludeStyles wanneer beide lijsten niet leeg zijn.
   * Werkt alleen wanneer styles niet expliciet is ingesteld.
   */
  includeStyles?: string[];

  /**
   * Optioneel: styles met deze exacte, hoofdlettergevoelige namen uit de
   * capabilities uitsluiten bij gebruik van useCapabilities. Een lege lijst
   * beperkt niets. Werkt alleen wanneer styles niet expliciet is ingesteld.
   */
  excludeStyles?: string[];

  /**
   * Optioneel: De name van de actieve style van deze laag. In styles moet ook een style aanwezig zijn met deze name.
   * Als activeStyle niet is ingesteld, dan wordt de eerste style in styles gebruikt als actieve style.
   * Een expliciet ingestelde activeStyle wordt niet aangepast door includeStyles of excludeStyles.
   * Dit wordt momenteel alleen gesupport voor WMS, WMTS en vector tile layers.
   */
  activeStyle?: string;

  /**
   * Optioneel: wanneer true, dan worden bij het laden van de webservices de capabilities
   * van de service opgehaald en worden de layerOptions daarmee aangevuld (bijvoorbeeld
   * `title`, `minResolution`, `maxResolution` en `styles`).
   * Reeds ingestelde waarden worden niet overschreven.
   * Na het succesvol ophalen van de capabilities wordt deze waarde op false gezet, zodat de
   * capabilities niet opnieuw worden opgehaald. Default false.
   */
  useCapabilities?: boolean;
}

/**
 * Extra opties voor lagen die klikbare functionaliteit ondersteunen.
 * Breidt AbstractConfigurableLayerOptions uit.
 */
export interface AbstractClickableLayerOptions extends AbstractConfigurableLayerOptions {
  /**
   * Optioneel: Instellen dat er op de kaartlaag geklikt kan worden,
   * waardoor er informatie door middel van een 'GetFeatureInfo' request wordt opgehaald.
   * De FeatureInfo is ook afhankelijk van de ingestelde [minResolution] en
   * [maxResolution] of deze beschikbaar is.
   * Let op: om op een kaartlaag te kunnen selecteren, moet getFeatureInfoOnSingleclick op true gezet worden.
   */
  getFeatureInfoOnSingleclick?: boolean;

  /**
   * Optioneel: Instellen van het maximaal op te halen aantal geografische objecten
   * bij het gebruik van _ getFeatureInfoOnSingleclick_. Bij het niet instellen
   * van de property worden default maximaal 8 objecten per request opgehaald.
   */
  maxFeaturesOnSingleclick?: number;
}
