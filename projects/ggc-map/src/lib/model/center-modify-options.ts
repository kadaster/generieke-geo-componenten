import { StyleLike } from "ol/style/Style";
import { CenterBaseOptions } from "./center-base-options";

/**
 * Instellingen voor het wijzigen van objecten met een roos in het midden van de kaart.
 */
export interface CenterModifyOptions extends CenterBaseOptions {
  /** Stijl van een object dat de roos momenteel highlight. */
  highlightStyle?: StyleLike;

  /** Stijl van een object tijdens het wijzigen. */
  modifyStyle?: StyleLike;

  /** Stijl van het geselecteerde punt voordat het wordt gewijzigd. */
  selectedPointStyle?: StyleLike;

  /** Stijl van het punt tijdens het wijzigen. */
  modifyPointStyle?: StyleLike;

  /** Afstand in pixels waarbinnen een object of punt wordt geselecteerd. Default: 6. */
  pixelTolerance?: number;

  /** KeyboardEvent.code voor het volgende punt. Default: `BracketRight`. */
  customKeyNextPoint?: string;

  /** KeyboardEvent.code voor het vorige punt. Default: `BracketLeft`. */
  customKeyPrevPoint?: string;
}
