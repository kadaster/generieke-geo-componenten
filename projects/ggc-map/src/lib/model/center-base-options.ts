import { StyleLike } from "ol/style/Style";

/**
 * Algemene instellingen voor interacties met het midden van de kaart.
 */
export interface CenterBaseOptions {
  /**
   * Stijl van de markering in het midden van de kaart.
   * De standaardstijl hangt af van de interactie en de opgegeven bron.
   */
  crossHairStyle?: StyleLike;
}
