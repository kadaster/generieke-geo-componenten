import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  GgcLayerService,
  GgcMapComponent,
  Webservice
} from "@kadaster/ggc-map";
import { LayerChangedEventTrigger } from "@kadaster/ggc-models";
import GeoJSON from "ol/format/GeoJSON";
import * as overijssel from "./overijssel.json";
import * as gelderland from "./gelderland.json";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { ComponentInfo } from "../../component-info.model";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import { Tags } from "../../tags.enum";

@Component({
  selector: "ggc-home-example-search-location",
  imports: [GgcMapComponent, ExampleFormatComponent],
  templateUrl: "./example-layer-geojson-adv.component.html"
})
export class ExampleLayerGeojsonComponentAdv
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/layer-geojson-adv",
    title: "Toevoegen en verwijderen Features: JSON-format (GeoJSON)",
    introduction: "Toevoegen en verwijderen van features aan een GeoJSON-laag.",
    components: [Components.GGC_MAP],
    theme: [Themes.KAARTLAGEN],
    tags: [Tags.LAYER],
    imageLocation:
      "code/examples/example-layer/example-layer-geojson/example-layer-geojson.png"
  };
  urlComponentModule =
    "example-layer/example-layer-geojson/example-layer-geojson.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/interfaces/ggc-map_src_public-api.GeojsonLayerOptions.html`;
  // DOCS-SKIP:END

  protected mapConfig: Webservice[];
  protected readonly mapIndex = "example-layer-geojson";
  protected readonly layerReady = signal(false);

  private readonly layerService = inject(GgcLayerService);
  private readonly layerDestroyRef = inject(DestroyRef);
  private readonly geoJsonFormat = new GeoJSON({
    dataProjection: "EPSG:28992",
    featureProjection: "EPSG:28992"
  });
  ngOnInit() {
    this.layerService
      .getLayerChangedObservable()
      .pipe(takeUntilDestroyed(this.layerDestroyRef))
      .subscribe((event) => {
        if (
          event.mapIndex === this.mapIndex &&
          event.layerId === "Provincies"
        ) {
          if (event.eventTrigger === LayerChangedEventTrigger.LAYER_ADDED) {
            this.layerReady.set(true);
          } else if (
            event.eventTrigger === LayerChangedEventTrigger.LAYER_REMOVED
          ) {
            this.layerReady.set(false);
          }
        }
      });

    this.httpClient
      .get(
        "code/examples/example-layer/example-layer-geojson-adv/kaartconfig.json"
      )
      .subscribe((data) => {
        this.mapConfig = data as Webservice[];
      });
  }

  protected addOverijssel() {
    const features = this.geoJsonFormat.readFeatures(overijssel);
    this.layerService.addFeaturesToLayer(features, "provincies", this.mapIndex);
  }
  protected removeAllFeatures() {
    this.layerService.setFeaturesInLayer([], "provincies", this.mapIndex);
  }
  protected addGelderland() {
    const features = this.geoJsonFormat.readFeatures(gelderland);
    this.layerService.addFeaturesToLayer(features, "provincies", this.mapIndex);
  }
}
