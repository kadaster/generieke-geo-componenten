import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { merge } from "rxjs";
import {
  GgcLayerService,
  GgcMapComponent,
  GgcMapEventsService,
  GgcMapService,
  Webservice
} from "@kadaster/ggc-map";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { ComponentInfo } from "../../component-info.model";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import { Tags } from "../../tags.enum";
import VectorLayer from "ol/layer/Vector";
import {
  FeatureInfoCollection,
  GgcFeatureInfoComponent
} from "@kadaster/ggc-feature-info";
import {
  LayerChangedEvent,
  LayerChangedEventTrigger
} from "@kadaster/ggc-models";

@Component({
  selector: "ggc-home-example-layer-geojson-ogc",
  imports: [GgcMapComponent, ExampleFormatComponent, GgcFeatureInfoComponent],
  templateUrl: "./example-layer-geojson-ogc.component.html"
})
export class ExampleLayerGeojsonOgcComponent
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/layer-geojson-ogc",
    title: "Kaartlaag toevoegen: OGC API - Features (GeoJSON)",
    introduction:
      "Voeg landelijke CBS-buurten toe aan de kaart met OGC API - Features.",
    components: [Components.GGC_MAP],
    theme: [Themes.KAARTLAGEN],
    tags: [Tags.LAYER, Tags.OGC_API],
    imageLocation:
      "code/examples/example-layer/example-layer-geojson-ogc/example-layer-geojson-ogc.png"
  };
  urlComponentModule =
    "example-layer/example-layer-geojson-ogc/example-layer-geojson-ogc.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/interfaces/ggc-map_src_public-api.GeojsonLayerOptions.html`;
  // DOCS-SKIP:END
  protected mapConfig: Webservice[];
  protected mapIndex = "GeoJsonOgcExample";

  protected readonly features = signal<FeatureInfoCollection | undefined>(
    undefined
  );

  private readonly mapService = inject(GgcMapService);
  private readonly layerService = inject(GgcLayerService);
  private readonly mapEventsService = inject(GgcMapEventsService);
  private readonly componentDestroyRef = inject(DestroyRef);

  ngOnInit() {
    merge(
      this.mapEventsService.getMoveendObservableForMap(this.mapIndex),
      this.mapEventsService.getZoomendObservableForMap(this.mapIndex)
    )
      .pipe(takeUntilDestroyed(this.componentDestroyRef))
      .subscribe(() => this.handleMapViewChange());

    this.layerService
      .getLayerChangedObservable()
      .pipe(takeUntilDestroyed(this.componentDestroyRef))
      .subscribe((event: LayerChangedEvent) => this.handleLayerChanged(event));

    this.httpClient
      .get(
        "code/examples/example-layer/example-layer-geojson-ogc/kaartconfig.json"
      )
      .subscribe((data) => {
        this.mapConfig = data as Webservice[];
        this.mapService.zoomToCoordinate([194195, 465885], this.mapIndex, 9);
      });
  }

  private handleMapViewChange(): void {
    const map = this.mapService.getMap(this.mapIndex);
    const bbox = map.getView().calculateExtent(map.getSize()).join(",");

    this.layerService.setUrlParameters(
      [
        {
          parameterName: "bbox-crs",
          parameterValue: "http://www.opengis.net/def/crs/EPSG/0/28992"
        },
        { parameterName: "bbox", parameterValue: bbox },
        {
          parameterName: "crs",
          parameterValue: "http://www.opengis.net/def/crs/EPSG/0/28992"
        }
      ],
      "buurten",
      this.mapIndex
    );
  }

  private handleLayerChanged(event: LayerChangedEvent): void {
    if (
      event.mapIndex !== this.mapIndex ||
      event.layerId !== "buurten" ||
      event.eventTrigger !== LayerChangedEventTrigger.LAYER_LOADED
    ) {
      return;
    }

    const layer = this.layerService.getLayer("buurten", this.mapIndex);
    if (!(layer instanceof VectorLayer)) {
      this.features.set(undefined);
      return;
    }

    const features = layer.getSource()?.getFeatures() ?? [];
    this.features.set(
      new FeatureInfoCollection(
        "buurten",
        features,
        "CBS-buurten 2026",
        "buurten"
      )
    );
  }
}
