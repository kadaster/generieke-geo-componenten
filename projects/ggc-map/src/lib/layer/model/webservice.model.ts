import { AbstractConfigurableLayerOptions } from "./abstract-layer.model";
import { Webservice2DType } from "@kadaster/ggc-models";

/**
 * Interface voor het configureren van webservices.
 */
/** @inline */
interface WebserviceBase {
  /** Type service */
  type: Webservice2DType;

  /** Optioneel: titel van de service */
  title?: string;

  /** URL van de service */
  url: string;

  /** extra http headers zoals bijvoorbeeld een API-key bij het opvragen van een webservice. Werkt momenteel alleen voor geojson. */
  customHeaders?: [string, string][];

  serviceId?: string;
  visible?: boolean;
  zIndex?: number;
}

/** @inline */
type WithoutLayers = {
  /** Verplicht `true` wanneer `layers` ontbreekt. */
  requestCapabilities: true;
  layers?: undefined;
} & (
  | {
      /** Alleen lagen met deze exacte `layerName`-waarden; een lege lijst beperkt niets. */
      includeLayers?: string[];
      excludeLayers?: never;
    }
  | {
      includeLayers?: never;
      /** Sluit lagen met deze exacte `layerName`-waarden uit; een lege lijst beperkt niets. */
      excludeLayers?: string[];
    }
);

/** @inline */
type WithLayers = {
  requestCapabilities?: boolean;

  /** Kaartlagen die van de service opgehaald worden */
  layers: AbstractConfigurableLayerOptions[];
};

/**
 * Interface voor het configureren van webservices.
 */
export type Webservice = WebserviceBase & (WithoutLayers | WithLayers);
