import { Component, inject, OnInit, signal } from "@angular/core";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { ComponentInfo } from "../../component-info.model";
import {
  GgcLayerService,
  GgcMapComponent,
  GgcMapEventsService,
  GgcMapService,
  Webservice
} from "@kadaster/ggc-map";
import {
  Dataset,
  DatasetLabelTemplateDirective,
  DatasetTreeMapConnectService,
  GgcDatasetTreeComponent,
  LayerLabelTemplateDirective,
  Theme
} from "@kadaster/ggc-dataset-tree";
import { FormsModule } from "@angular/forms";
import { ViewerType } from "@kadaster/ggc-models";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import { Tags } from "../../tags.enum";
import { forkJoin } from "rxjs";
import type { LivecodesConfigFactory } from "../../example-format/livecodes/livecodes.component";
import { createDatasetTreeTemplatesLivecodesConfig } from "./example-dataset-tree-templates.livecodes";

@Component({
  selector: "ggc-home-example-dataset-tree-templates",
  imports: [
    GgcMapComponent,
    GgcDatasetTreeComponent,
    FormsModule,
    ExampleFormatComponent,
    DatasetLabelTemplateDirective,
    LayerLabelTemplateDirective
  ],
  templateUrl: "./example-dataset-tree-templates.component.html",
  styleUrl: "./example-dataset-tree-templates.component.scss"
})
export class ExampleDatasetTreeTemplatesComponent
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/dataset-tree-label-template",
    title: "Label bij kaartlaag keuze",
    introduction:
      "Bij kaartlagen in de dataset-tree kunnen labels getoond worden.",
    components: [Components.GGC_DATASET_TREE],
    theme: [Themes.KAARTWEERGAVE_KIEZEN],
    tags: [Tags.DATASET, Tags.LAYER],
    imageLocation:
      "code/examples/example-dataset-tree/example-dataset-tree-templates/example-dataset-tree-templates.png"
  };
  tsDocsUrl = `${document.baseURI}tsdocs/classes/ggc-dataset-tree_src_public-api.GgcDatasetTreeComponent.html`;
  urlComponentModule =
    "example-dataset-tree/example-dataset-tree-templates/example-dataset-tree-templates.component.ts";
  // DOCS-SKIP:END
  mapIndex = "example-dataset-tree-templates";
  mapConfig: Webservice[];
  datasetTreeConfig: Theme[];
  protected readonly livecodesConfigFactory = signal<
    LivecodesConfigFactory | undefined
  >(undefined);
  protected resolution: number | undefined;
  protected dataset: any;
  private readonly mapEventsService = inject(GgcMapEventsService);
  private readonly mapService = inject(GgcMapService);
  private readonly layerService = inject(GgcLayerService);

  private readonly connectService = inject(DatasetTreeMapConnectService);

  private readonly datasetTypeCache = new Map<string, string>();

  ngOnInit() {
    forkJoin([
      this.httpClient.get<Webservice[]>(
        "code/examples/example-dataset-tree/example-dataset-tree-templates/kaartconfig.json"
      ),
      this.httpClient.get<Theme[]>(
        "code/examples/example-dataset-tree/example-dataset-tree-templates/treeconfig.json"
      )
    ]).subscribe(([mapConfig, datasetTreeConfig]) => {
      this.mapConfig = mapConfig;
      this.datasetTreeConfig = datasetTreeConfig;
      const mapConfigSource = JSON.stringify(mapConfig, null, 2);
      const datasetTreeConfigSource = JSON.stringify(
        datasetTreeConfig,
        null,
        2
      );
      this.livecodesConfigFactory.set((exampleHtml) =>
        createDatasetTreeTemplatesLivecodesConfig(
          exampleHtml,
          mapConfigSource,
          datasetTreeConfigSource
        )
      );
    });
    this.mapEventsService
      .getZoomendObservableForMap(this.mapIndex)
      .subscribe(() => {
        this.resolution = this.mapService
          .getMap(this.mapIndex)
          .getView()
          .getResolution();
      });
  }

  getTypeOfDataset(dataset: Dataset): string {
    const firstLayerId = dataset.services[0].layers?.[0].layerId;

    if (!firstLayerId) {
      throw new Error(
        "layers object is empty, cannot determine type of dataset"
      );
    }

    if (!this.datasetTypeCache.has(firstLayerId)) {
      this.datasetTypeCache.set(firstLayerId, "loading");

      this.connectService
        .getTypeOfLayer(firstLayerId, this.mapIndex, ViewerType.TWEE_D)
        .then((type) => {
          this.datasetTypeCache.set(firstLayerId, type.toUpperCase());
        });
    }

    return this.datasetTypeCache.get(firstLayerId)!;
  }

  getEnabled(layerId: string) {
    return this.layerService.getEnabled(layerId, this.mapIndex);
  }

  getTitle(layerId: string) {
    return this.layerService.getTitle(layerId, this.mapIndex);
  }

  zoomToVisible(layerId: string) {
    let layerResolution: number = this.resolution!;
    const layerConfig = this.layerService.getLayerConfig(
      layerId,
      this.mapIndex
    );
    if (layerConfig) {
      const maxresolution = layerConfig.maxResolution;
      const minresolution = layerConfig.minResolution;
      if (maxresolution && this.resolution! >= maxresolution) {
        //op exact de max resolution is de layer nog niet zichtbaar
        //trek er 1% van af
        layerResolution = maxresolution * 0.99;
      }
      if (minresolution && this.resolution! < minresolution) {
        layerResolution = minresolution * 1.01;
      }
    }
    this.mapService
      .getMap(this.mapIndex)
      .getView()
      .setResolution(layerResolution);
  }
}
