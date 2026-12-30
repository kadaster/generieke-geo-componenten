import { AfterViewInit, Component, inject, OnInit } from "@angular/core";
import {
  GgcLayerService,
  GgcMapComponent,
  GgcSelectionService,
  Webservice
} from "@kadaster/ggc-map";
import { GgcFeatureInfoComponent } from "@kadaster/ggc-feature-info";
import {
  GgcSearchLocationComponent,
  SearchLocationOptions
} from "@kadaster/ggc-search-location";
import { FormsModule } from "@angular/forms";
import Fill from "ol/style/Fill";
import Stroke from "ol/style/Stroke";
import Style from "ol/style/Style";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { ComponentInfo } from "../../component-info.model";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import { Tags } from "../../tags.enum";

const layerIds = ["provincies", "gemeentes", "adressen"] as const;
type MapLayerId = (typeof layerIds)[number];

const searchCollectionIds: Record<MapLayerId, string> = {
  provincies: "provinciegebied",
  gemeentes: "gemeentegebied",
  adressen: "adres"
};

@Component({
  selector: "ggc-home-example-search-location-simulte-click-on-map",
  imports: [
    ExampleFormatComponent,
    FormsModule,
    GgcFeatureInfoComponent,
    GgcMapComponent,
    GgcSearchLocationComponent
  ],
  templateUrl: "./example-search-location-simulte-click-on-map.component.html",
  styleUrl: "./example-search-location-simulte-click-on-map.component.scss"
})
export class ExampleSimulteClickOnMapComponent
  extends ExampleFormatComponent
  implements OnInit, AfterViewInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/search-location-simulte-click-on-map",
    title: "Zoekresultaten selecteren op de kaart",
    introduction:
      "Selecteer een provincie, gemeente of adres via de zoekbalk en bekijk de objectinformatie.",
    components: [
      Components.GGC_SEARCH_LOCATION,
      Components.GGC_MAP,
      Components.GGC_FEATURE_INFO
    ],
    theme: [Themes.ZOEKEN],
    tags: [Tags.SEARCH, Tags.SELECT, Tags.OBJECTINFO]
  };
  urlComponentModule =
    "example-search-location/example-search-location-simulte-click-on-map/example-search-location-simulte-click-on-map.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/classes/ggc-search-location_src_public-api.GgcSearchLocationComponent.html`;
  // DOCS-SKIP:END

  protected readonly mapIndex = "search-location-simulte-click-on-map";
  protected mapConfig: Webservice[] = [];
  protected selectMode: "single" | "multi" = "single";
  protected selectedMapLayer: MapLayerId = "provincies";
  protected searchLocationOptions: SearchLocationOptions = {
    customCollections: [
      {
        id: searchCollectionIds.provincies,
        version: 1,
        relevance: 1
      }
    ],
    mapIndex: this.mapIndex,
    simulateClickOnMap: true,
    zoomToResult: true
  };

  private readonly layerService = inject(GgcLayerService);
  private readonly selectionService = inject(GgcSelectionService);
  private readonly selectionStyle = new Style({
    fill: new Fill({
      color: "rgba(0, 147, 190, 0.2)"
    }),
    stroke: new Stroke({
      color: "#0093be",
      width: 3
    })
  });

  ngOnInit(): void {
    this.httpClient
      .get<Webservice[]>(
        "code/examples/example-search-location/example-search-location-simulte-click-on-map/kaartconfig.json"
      )
      .subscribe((data) => {
        this.mapConfig = data;
      });
  }

  ngAfterViewInit(): void {
    this.startSelection();
  }

  protected handleSelectModeChange(): void {
    this.startSelection();
  }

  protected handleMapLayerChange(): void {
    const activeLayerId = this.selectedMapLayer;
    const inactiveLayerIds = layerIds.filter(
      (mapLayerId) => mapLayerId !== activeLayerId
    );

    this.layerService.setVisibilityLayers(
      inactiveLayerIds,
      false,
      this.mapIndex
    );
    this.layerService.setVisibilityLayers([activeLayerId], true, this.mapIndex);
    this.searchLocationOptions = {
      ...this.searchLocationOptions,
      customCollections: [
        {
          id: searchCollectionIds[activeLayerId],
          version: 1,
          relevance: 1
        }
      ]
    };
    this.startSelection();
  }

  private startSelection(): void {
    this.selectionService.startSelect(
      {
        layerIds: [this.selectedMapLayer],
        selectMode: this.selectMode,
        style: this.selectionStyle
      },
      this.mapIndex
    );
  }
}
