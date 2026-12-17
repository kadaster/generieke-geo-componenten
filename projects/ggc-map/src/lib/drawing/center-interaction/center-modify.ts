import { LineString, Point, Polygon } from "ol/geom";
import Feature from "ol/Feature";
import { DrawEvent, DrawOnSignature } from "ol/interaction/Draw";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import OlMap from "ol/Map";
import { EventsKey } from "ol/events";
import { StyleLike } from "ol/style/Style";
import { Coordinate } from "ol/coordinate";
import {
  CenterBase,
  CenterBaseOptions,
  FeatureCoordinateResult
} from "./center-base";
import {
  coordinateIsOnSegment,
  coordinatesAreEqual,
  getClosestCoordinate,
  getClosestSegmentCoordinate,
  getClosestVertex,
  getCoordinatesOfFeature,
  getCoordinatesOfFeatureWithMiddlePoints,
  getLineWithoutLastCoord,
  getPolygonWithoutSecondToLastCoord,
  intersectsCoordinate,
  isCoordinateInFeature
} from "./center-coordinate-utils";
import {
  defaultHighlightStyle,
  defaultModifyStyle,
  defaultPointModifyStyle,
  defaultSelectedPointStyle
} from "./default-modify-style";

enum TabCoordinateDirection {
  Next,
  Previous
}

export interface CenterModifyOptions extends CenterBaseOptions {
  targetSource: VectorSource;
  highlightStyle?: StyleLike;
  modifyStyle?: StyleLike;
  selectedPointStyle?: StyleLike;
  modifyPointStyle?: StyleLike;
  pixelTolerance?: number;
  customKeyNextPoint?: string;
  customKeyPrevPoint?: string;
}

export class CenterModify extends CenterBase {
  // type voor on overgenomen uit ol>interaction>Draw.d.ts
  on: DrawOnSignature<EventsKey>;

  private sketchFeature: Feature | undefined;
  private readonly modifyOverlay: VectorLayer;
  private readonly selectedPointOverlay: VectorLayer | undefined;
  private readonly targetSource: VectorSource;
  private modifiedIndex: number | undefined;
  private readonly pixelTolerance: number = 6;
  private highlightedFeature: Feature | undefined;
  private selectedFeatureCurrentCoordinateIndex: number | undefined;
  private selectedPointStyle: StyleLike | undefined;
  private modifyPointStyle: StyleLike | undefined;
  private highlightStyle: StyleLike | undefined;
  private modifyStyle: StyleLike | undefined;

  private keyNextPoint = "BracketRight"; // ]
  private keyPrevPoint = "BracketLeft"; // [

  constructor(options: CenterModifyOptions) {
    super(options);
    this.modifyOverlay = this.createVectorLayerWithStyle(
      options.highlightStyle ?? defaultHighlightStyle,
      Infinity
    );
    this.selectedPointOverlay = this.createVectorLayerWithStyle(
      options.selectedPointStyle ?? defaultSelectedPointStyle,
      Infinity
    );
    this.highlightStyle = options.highlightStyle;
    this.selectedPointStyle = options.selectedPointStyle;
    this.modifyPointStyle = options.modifyPointStyle;
    this.modifyStyle = options.modifyStyle;
    this.targetSource = options.targetSource;
    if (options.pixelTolerance) {
      this.pixelTolerance = options.pixelTolerance;
    }
    this.setOptionalCustomKeys(options);
    globalThis.addEventListener("keypress", this.handleKeyPress);
  }

  setMap(map: OlMap | null): void {
    super.setMap(map);
    this.modifyOverlay.setMap(map);
    this.selectedPointOverlay!.setMap(map);
    this.placeCrossHairOverlayOnTop();
    this.updateCenterPoint();
  }

  /**
   * Start het bewerken van een feature met center interaction
   */
  startModifyCurrentPoint(): void {
    const featureCoordinate = this.getClosestFeatureCoordinate(
      this.targetSource.getFeatures(),
      this.centerPoint.getCoordinates(),
      this.pixelTolerance
    );

    if (!featureCoordinate) {
      return;
    }
    const feature = featureCoordinate.feature;
    const coordinate = featureCoordinate.coordinate;
    this.targetSource.removeFeature(feature);
    this.modifyOverlay.getSource()!.addFeature(feature);
    this.sketchFeature = feature;
    if (coordinate) {
      this.modifiedIndex = this.coordinateOfFeatureToIndex(feature, coordinate);
    }
    this.modifyOverlay.setStyle(this.modifyStyle ?? defaultModifyStyle);
    this.selectedPointOverlay?.setStyle(
      this.modifyPointStyle ?? defaultPointModifyStyle
    );
    this.updateCenterPoint();
  }

  finishModify(): void {
    const sketchFeature = this.abortModifying();
    if (!sketchFeature) {
      return;
    }
    this.dispatchEvent(new DrawEvent("modifyend", sketchFeature));
    this.targetSource?.addFeature(sketchFeature);
    this.modifyOverlay.setStyle(this.highlightStyle ?? defaultHighlightStyle);
    this.selectedPointOverlay?.setStyle(
      this.selectedPointStyle ?? defaultSelectedPointStyle
    );

    this.updateCenterPoint();
  }

  removeModifyCurrentPoint(): void {
    const featureCoordinate = this.getClosestFeatureCoordinate(
      this.targetSource.getFeatures(),
      this.centerPoint.getCoordinates(),
      this.pixelTolerance
    );

    if (!featureCoordinate) {
      return;
    }

    const feature = featureCoordinate.feature;
    const selectedCoordinate = featureCoordinate.coordinate;

    if (feature.getGeometry() instanceof Point) {
      this.targetSource.removeFeature(feature);
      this.modifyOverlay.getSource()?.clear();
      this.highlightedFeature = undefined;
    } else if (feature.getGeometry() instanceof LineString) {
      const lineString = feature.getGeometry() as LineString;
      const originalCoordinatesLineString = lineString.getCoordinates();
      if (
        originalCoordinatesLineString.some((coordinate) =>
          coordinatesAreEqual(coordinate, selectedCoordinate)
        )
      ) {
        const filteredCoordinates = originalCoordinatesLineString.filter(
          (coordinate) => !coordinatesAreEqual(coordinate, selectedCoordinate)
        );
        if (filteredCoordinates.length > 1) {
          lineString.setCoordinates(filteredCoordinates);
        } else {
          this.targetSource.removeFeature(feature);
          this.modifyOverlay.getSource()?.clear();
          this.highlightedFeature = undefined;
        }
      }
    } else if (feature.getGeometry() instanceof Polygon) {
      const polygon = feature.getGeometry() as Polygon;
      const originalCoordinatesPolygon = polygon.getCoordinates()[0];
      if (
        originalCoordinatesPolygon.some((coordinate) =>
          coordinatesAreEqual(coordinate, selectedCoordinate)
        )
      ) {
        const filteredCoordinates = originalCoordinatesPolygon.filter(
          (coordinate) => !coordinatesAreEqual(coordinate, selectedCoordinate)
        );
        if (filteredCoordinates.length > 2) {
          const first = filteredCoordinates[0];
          const last = filteredCoordinates.at(-1);

          if (last && !coordinatesAreEqual(first, last)) {
            filteredCoordinates.push([...first]);
          }

          polygon.setCoordinates([filteredCoordinates]);
        }

        if (filteredCoordinates.length <= 3) {
          this.targetSource.removeFeature(feature);
          this.modifyOverlay.getSource()?.clear();
          this.highlightedFeature = undefined;
        }
      }
    }
    this.placeSelectedPoint();
    this.getNewHightlightedFeature();
  }

  /*
   * Geeft de Geometry die getekend wordt terug,
   * zonder de huidige positie van de cursor.
   */
  getSketchCoordinates() {
    const sketchGeometry = this.sketchFeature?.getGeometry();
    if (sketchGeometry) {
      switch (sketchGeometry.getType()) {
        case "Point":
          return [(sketchGeometry as Point).getCoordinates()];
        case "LineString":
          return getLineWithoutLastCoord(sketchGeometry as LineString);
        case "Polygon":
          return getPolygonWithoutSecondToLastCoord(sketchGeometry as Polygon);
        default:
          console.warn("Unknown geometry type");
          return [];
      }
    }
    // if no current sketch geometry, return the highlighted feature
    const highlightedFeature = this.getClosestFeatureCoordinate(
      this.targetSource.getFeatures(),
      this.centerPoint.getCoordinates(),
      this.pixelTolerance
    )?.feature;

    if (highlightedFeature) {
      return getCoordinatesOfFeature(highlightedFeature) ?? [];
    }

    return [];
  }

  cleanup() {
    super.cleanup();
    this.finishModify();
    const map = this.getMap();
    if (map) {
      map.removeLayer(this.selectedPointOverlay!);
      map.removeLayer(this.modifyOverlay);
    }
    globalThis.removeEventListener("keypress", this.handleKeyPress);
  }

  protected updateCenterPoint() {
    super.updateCenterPoint();
    if (this.sketchFeature) {
      switch (this.sketchFeature?.getGeometry()!.getType()) {
        case "Point":
          this.updatePoint();
          break;
        case "LineString":
          this.updateLineString(
            this.sketchFeature?.getGeometry() as LineString
          );
          break;
        case "Polygon":
          this.updatePolygon(this.sketchFeature?.getGeometry() as Polygon);
          break;
      }
    }
    this.updateHighlightSelection();
    this.placeSelectedPoint();
  }

  private getClosestFeatureCoordinate(
    features: Feature[],
    coordinate: Coordinate,
    pixelTolerance = 6
  ): FeatureCoordinateResult | undefined {
    const closestVertex = getClosestVertex(features, coordinate);
    if (
      closestVertex &&
      this.calculatePixelDistanceOfCoordinates(
        closestVertex.coordinate,
        coordinate
      ) < pixelTolerance
    ) {
      return closestVertex;
    }

    const closestSegmentCoordinate = getClosestSegmentCoordinate(
      features,
      coordinate
    );
    if (
      closestSegmentCoordinate &&
      this.calculatePixelDistanceOfCoordinates(
        closestSegmentCoordinate.coordinate,
        coordinate
      ) < pixelTolerance
    ) {
      return closestSegmentCoordinate;
    }

    return undefined;
  }

  private getFeatureAtCoordinateWithTolerance(
    features: Feature[]
  ): Feature | undefined {
    const map = this.getMap();
    if (!map) {
      console.warn("geen map gevonden voor feature");
      return undefined;
    }
    const centerCoordinates = this.centerPoint.getCoordinates();

    // Get first the closest feature and if none in the pixel tolerance, check if a feature intersects the coordinate
    // With this order, a line under a polygon can still be selected
    const closestFeature = this.getClosestFeatureCoordinate(
      features,
      centerCoordinates,
      this.pixelTolerance
    )?.feature;

    if (closestFeature) {
      return closestFeature;
    }

    for (const feature of features) {
      if (intersectsCoordinate(feature, centerCoordinates)) {
        return feature;
      }
    }

    return undefined;
  }

  private updateHighlightSelection() {
    const newHighlightedFeature = this.getNewHightlightedFeature();

    if (this.highlightedFeature != newHighlightedFeature) {
      // reset the current coordinate index for tabbing between the feature points
      this.selectedFeatureCurrentCoordinateIndex = undefined;
    }
    this.highlightedFeature = newHighlightedFeature;

    const source = this.modifyOverlay.getSource();
    if (!source) {
      return;
    }
    source.clear();
    if (this.highlightedFeature) {
      source.addFeature(new Feature(this.highlightedFeature.getGeometry()));
    }
  }

  private getNewHightlightedFeature() {
    // If modify is active, return modified feature
    if (this.sketchFeature) {
      return this.sketchFeature;
    }

    // If current selected feature is still within pixelTolerance, prioritize currently selected feature
    if (
      this.highlightedFeature &&
      this.getClosestFeatureCoordinate(
        [this.highlightedFeature],
        this.centerPoint.getCoordinates(),
        this.pixelTolerance
      )
    ) {
      return this.highlightedFeature;
    }

    // Else return closest feature for highlighting
    return this.getFeatureAtCoordinateWithTolerance([
      ...this.targetSource.getFeatures(),
      ...(this.modifyOverlay.getSource()?.getFeatures() ?? [])
    ]);
  }

  private updatePoint() {
    const center = this.getMap()?.getView().getCenter();
    if (center) {
      this.sketchFeature?.setGeometry(new Point(center));
    }
  }

  private updateLineString(geometry: LineString) {
    const coords = geometry.getCoordinates();
    const center = this.getMap()?.getView().getCenter();
    if (this.modifiedIndex !== undefined) {
      coords.splice(this.modifiedIndex, 1, center!);
    }
    geometry.setCoordinates(coords);
  }

  private updatePolygon(geometry: Polygon) {
    const coords = geometry.getCoordinates()[0];
    const center = this.getMap()?.getView().getCenter();
    if (this.modifiedIndex !== undefined) {
      coords.splice(this.modifiedIndex, 1, center!);
      if (this.modifiedIndex == 0) {
        // First and last coordinate of a polygon should be the same
        coords.splice(-1, 1, center!);
      }
    }
    geometry.setCoordinates([coords]);
  }

  /**
   * Return the coordiante-index of the provided coordinate in the feature, returns undefined if the coordinate is not on the feature.
   * If the coordinate is on a segment instead of an existing vertex, a new vertex is inserted and that newly created index is returned.
   * If the feature is a point, undefined is returned, as a point does not have indices.
   * @param feature
   * @param coordinate
   * @private
   */
  private coordinateOfFeatureToIndex(
    feature: Feature,
    coordinate: Coordinate
  ): number | undefined {
    const geometry = feature.getGeometry();
    if (!geometry || geometry.getType() == "Point") {
      return undefined;
    }

    const coordinateInFeature = isCoordinateInFeature(feature, coordinate);
    switch (coordinateInFeature) {
      case "vertex": {
        const coordinates = getCoordinatesOfFeature(feature);
        const result = coordinates.findIndex((c) => {
          return coordinatesAreEqual(coordinate, c);
        });
        return result == -1 ? undefined : result;
      }
      case "segment": {
        return this.insertCoordinateInFeature(feature, coordinate);
      }
      default:
        return undefined;
    }
  }

  /**
   * Insert the provided coordinate as a new vertex inside an existing segment in the feature.
   * Return the index where it is inserted in the feature.
   * If no valid coordinate is provided or the feature is a point, undefined is returned.
   * @param feature
   * @param coordinate
   * @private
   */
  private insertCoordinateInFeature(
    feature: Feature,
    coordinate: Coordinate
  ): number | undefined {
    const geometry = feature.getGeometry();
    if (!geometry || geometry.getType() == "Point") {
      return undefined;
    }

    const featureCoordinates = getCoordinatesOfFeature(feature);
    for (let i = 0; i < featureCoordinates.length - 1; i++) {
      if (
        coordinateIsOnSegment(
          featureCoordinates[i],
          featureCoordinates[i + 1],
          coordinate
        )
      ) {
        featureCoordinates.splice(i + 1, 0, coordinate);
        if (geometry.getType() == "LineString") {
          (geometry as LineString).setCoordinates(featureCoordinates);
        } else if (geometry.getType() == "Polygon") {
          (geometry as Polygon).setCoordinates([featureCoordinates]);
        }
        return i + 1;
      }
    }
    return undefined;
  }

  private abortModifying() {
    const sketchFeature = this.sketchFeature;
    this.sketchFeature = undefined;
    this.modifyOverlay.getSource()!.clear(true);
    return sketchFeature;
  }

  private placeSelectedPoint() {
    const source = this.selectedPointOverlay!.getSource();
    if (!source) {
      return;
    }
    source.clear();

    if (!this.highlightedFeature) {
      return;
    }

    const coordinate = this.getClosestFeatureCoordinate(
      [this.highlightedFeature],
      this.centerPoint.getCoordinates(),
      this.pixelTolerance
    )?.coordinate;

    if (coordinate) {
      const pointFeature = new Feature(new Point(coordinate));
      source.addFeature(pointFeature);
    }
  }

  private readonly handleKeyPress = (evt: KeyboardEvent) => {
    if (!this.highlightedFeature) {
      return;
    }
    switch (evt.code) {
      case this.keyNextPoint:
        this.updateTabCoordinate(TabCoordinateDirection.Next);
        break;
      case this.keyPrevPoint:
        this.updateTabCoordinate(TabCoordinateDirection.Previous);
        break;
    }
    this.getMap()!.getView().setCenter(this.getCurrentTabCoordinate());
  };

  private updateTabCoordinate(direction: TabCoordinateDirection) {
    const highlightedFeature = this.highlightedFeature;
    if (!highlightedFeature) {
      return;
    }
    const coordinates =
      getCoordinatesOfFeatureWithMiddlePoints(highlightedFeature);
    if (coordinates.length === 0) {
      return;
    }

    const centerCoordinate = this.centerPoint.getCoordinates();

    // Zoek het dichtsbijzijnde (midden)punt:
    const { closestIndex, closestDistance } = this.getClosestTabCoordinate(
      coordinates,
      centerCoordinate
    );

    // Wanneer dichtbij, dan naar de vorige of volgende afhankelijk van direction
    if (closestDistance < this.pixelTolerance) {
      this.selectedFeatureCurrentCoordinateIndex =
        direction === TabCoordinateDirection.Next
          ? (closestIndex - 1 + coordinates.length) % coordinates.length
          : (closestIndex + 1) % coordinates.length;
      return;
    }

    // Anders kijken of we in de buurt zitten van een lijn (van het figuur):
    const outlineIndex = this.getTabCoordinateIndexOnOutline(
      highlightedFeature,
      coordinates,
      centerCoordinate,
      direction
    );

    // Buiten pixeltolerantie: kies het dichtstbijzijnde (midden)punt vanaf het kaartcentrum.
    this.selectedFeatureCurrentCoordinateIndex = outlineIndex ?? closestIndex;
  }

  private getClosestTabCoordinate(
    coordinates: (Coordinate | undefined)[],
    centerCoordinate: Coordinate
  ): { closestIndex: number; closestDistance: number } {
    let closestIndex = 0;
    let closestDistance = Infinity;
    coordinates.forEach((coordinate, index) => {
      if (!coordinate) {
        return;
      }
      const distance = this.calculatePixelDistanceOfCoordinates(
        centerCoordinate,
        coordinate
      );
      if (distance < closestDistance) {
        closestIndex = index;
        closestDistance = distance;
      }
    });
    return { closestIndex, closestDistance };
  }

  private getTabCoordinateIndexOnOutline(
    highlightedFeature: Feature,
    coordinates: (Coordinate | undefined)[],
    centerCoordinate: Coordinate,
    direction: TabCoordinateDirection
  ): number | undefined {
    const closestFeatureCoordinate = getClosestCoordinate(
      highlightedFeature,
      centerCoordinate
    );
    if (
      !closestFeatureCoordinate ||
      this.calculatePixelDistanceOfCoordinates(
        centerCoordinate,
        closestFeatureCoordinate
      ) >= this.pixelTolerance
    ) {
      return undefined;
    }

    // We zitten in de buurt van een lijn, dus we moeten zoeken om welke lijn dat gaat.
    // Bij een polygoon hoort ook het sluitsegment van het laatste naar het eerste punt.
    const segmentCount =
      highlightedFeature.getGeometry() instanceof Polygon
        ? coordinates.length
        : coordinates.length - 1;
    for (let index = 0; index < segmentCount; index++) {
      const nextIndex = (index + 1) % coordinates.length;
      const x = coordinates[index];
      const y = coordinates[nextIndex];
      if (x && y && coordinateIsOnSegment(x, y, closestFeatureCoordinate)) {
        // Richting -1 kiest x; richting +1 kiest y, ongeacht welk punt dichterbij ligt.
        return direction === TabCoordinateDirection.Next ? index : nextIndex;
      }
    }
    return undefined;
  }

  private getCurrentTabCoordinate() {
    if (
      !this.highlightedFeature ||
      this.selectedFeatureCurrentCoordinateIndex == undefined
    ) {
      return;
    }
    const coordinates = getCoordinatesOfFeatureWithMiddlePoints(
      this.highlightedFeature
    );
    return coordinates.at(this.selectedFeatureCurrentCoordinateIndex);
  }

  private setOptionalCustomKeys(options: CenterModifyOptions) {
    if (options.customKeyNextPoint) {
      this.keyNextPoint = options.customKeyNextPoint;
    }
    if (options.customKeyPrevPoint) {
      this.keyPrevPoint = options.customKeyPrevPoint;
    }
  }
}
