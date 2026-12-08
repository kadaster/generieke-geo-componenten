import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { ComponentInfo } from "../../component-info.model";
import {
  GgcLayerService,
  GgcMapComponent,
  GgcMapEventsService,
  GgcMapService,
  resolutionToZoomlevel,
  Webservice,
  zoomlevelToResolution
} from "@kadaster/ggc-map";
import { GgcDatasetTreeComponent, Theme } from "@kadaster/ggc-dataset-tree";
import { FormsModule } from "@angular/forms";
import { form, FormField, required } from "@angular/forms/signals";
import { Components } from "../../components.enum";
import { Tags } from "../../tags.enum";
import { RouterLink } from "@angular/router";
import { QwenMessage, QwenService } from "../../../service/qwen.service";
import { finalize } from "rxjs";
import { GgcLegendComponent } from "@kadaster/ggc-legend";
import { PdokLocationApiService } from "@kadaster/ggc-search-location";
import { Geometry } from "ol/geom";

@Component({
  selector: "ggc-home-example-dataset-tree-basic",
  imports: [
    GgcMapComponent,
    GgcDatasetTreeComponent,
    FormsModule,
    FormField,
    ExampleFormatComponent,
    RouterLink,
    GgcLegendComponent
  ],
  templateUrl: "./example-dataset-tree-adv.component.html",
  styleUrl: "./example-dataset-tree-adv.component.scss"
})
export class ExampleDatasetTreeAdvComponent
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/dataset-tree-advanced",
    title: "Kaartlagen aan-/uitzetten (uitgebreid)",
    introduction: "Zet kaartlagen aan of uit in een lijst met meer niveau's.",
    components: [Components.GGC_DATASET_TREE],
    theme: [],
    tags: [Tags.DATASET, Tags.LAYER],
    imageLocation:
      "code/examples/example-dataset-tree-basic/example-dataset-tree-basic.png"
  };
  urlComponentModule =
    "example-dataset-tree/example-dataset-tree-adv/example-dataset-tree-adv.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/classes/ggc-dataset-tree_src_public-api.GgcDatasetTreeComponent.html`;
  // DOCS-SKIP:END
  mapIndex = "example-dataset-tree-adv";
  mapConfig: Webservice[];
  datasetTreeConfig: Theme[];
  protected hideTree = true;
  protected showOnlyDatasets = false;
  protected showActiveCounters = false;
  protected iconAlignRight = false;
  protected expandTreeOnInit = false;
  // Custom icons
  protected iconCollapsed = "fa-solid fa-plus";
  protected iconExpanded = "fa-solid fa-minus";
  protected iconUnchecked = "fas fa-square";
  protected iconChecked = "fas fa-check-square";
  protected iconInfoUrl = "fa-regular fa-circle-question";

  protected resolution: number | undefined;
  protected readonly chatMessages = signal<QwenMessage[]>([]);
  protected readonly isSendingQuestion = signal(false);
  protected readonly chatError = signal("");
  private readonly questionModel = signal({ question: "" });
  protected readonly questionForm = form(this.questionModel, (schemaPath) => {
    required(schemaPath.question);
  });
  private readonly mapEventsService = inject(GgcMapEventsService);
  private readonly mapService = inject(GgcMapService);
  private readonly layerService = inject(GgcLayerService);
  private readonly qwenService = inject(QwenService);
  private readonly chatDestroyRef = inject(DestroyRef);
  private readonly pdokService = inject(PdokLocationApiService);

  private zoomlevel = 0;

  ngOnInit() {
    this.httpClient
      .get(
        "code/examples/example-dataset-tree/example-dataset-tree-adv/services-pdok.json"
      )
      .subscribe((data) => {
        this.mapConfig = data as Webservice[];
        this.qwenService.buildLayerContext(data as Webservice[]);
      });
    this.httpClient
      .get(
        "code/examples/example-dataset-tree/example-dataset-tree-adv/tree-pdok.json"
      )
      .subscribe((data) => {
        this.datasetTreeConfig = data as Theme[];
      });
    this.mapEventsService
      .getZoomendObservableForMap(this.mapIndex)
      .subscribe(() => {
        this.resolution = this.mapService
          .getMap(this.mapIndex)
          .getView()
          .getResolution();
      });
    this.mapEventsService
      .getZoomendObservableForMap(this.mapIndex)
      .subscribe((event) => {
        this.zoomlevel = event.map.getView().getZoom() ?? 0;
      });
    this.pdokService.setCustomCollections([
      {
        id: "adres",
        version: 1,
        relevance: 0.1
      },
      {
        id: "gemeentegebied",
        version: 1,
        relevance: 1
      },
      {
        id: "provinciegebied",
        version: 1,
        relevance: 0.9
      },
      {
        id: "woonplaats",
        version: 1,
        relevance: 0.5
      },
      {
        id: "perceel",
        version: 1,
        relevance: 0.4
      }
    ]);
  }

  protected sendQuestion(event: Event) {
    event.preventDefault();
    const question = this.questionModel().question.trim();
    if (!question || this.isSendingQuestion()) {
      return;
    }

    this.chatError.set("");
    this.chatMessages.update((messages) => [
      ...messages,
      { role: "user", content: question }
    ]);
    this.questionModel.set({ question: "" });
    this.isSendingQuestion.set(true);
    this.qwenService
      .chat(question)
      .pipe(
        takeUntilDestroyed(this.chatDestroyRef),
        finalize(() => this.isSendingQuestion.set(false))
      )
      .subscribe({
        next: (answer) => {
          this.chatMessages.update((messages) => [
            ...messages,
            { role: "assistant", content: answer.text ?? "" }
          ]);
          if (answer.layerIds !== undefined && answer.layerIds !== null) {
            this.layerService.setVisibilityLayers(
              answer.layerIds,
              false,
              this.mapIndex
            );
            this.layerService.setVisibilityLayers(
              answer.layerIds,
              true,
              this.mapIndex
            );

            const currentResolution = zoomlevelToResolution(this.zoomlevel);

            for (const layerId in answer.layerIds) {
              const layerConfig = this.layerService.getLayerConfig(
                layerId,
                this.mapIndex
              );
              if (layerConfig) {
                const minResolution = layerConfig.minResolution ?? 0;
                const maxResolution = layerConfig.maxResolution ?? Infinity;

                if (
                  (currentResolution < minResolution ||
                    currentResolution > maxResolution) &&
                  !answer.location
                ) {
                  const targetZoomLevel = resolutionToZoomlevel(
                    Math.max(
                      minResolution,
                      Math.min(maxResolution, currentResolution)
                    )
                  );
                  this.mapService
                    .getMap(this.mapIndex)
                    .getView()
                    .setZoom(targetZoomLevel + 0.1); // add a small offset to ensure the zoom level is within the desired range
                }
              }
            }

            if (answer.location) {
              this.pdokService.search(answer.location).subscribe((response) => {
                if (response.features.length > 0) {
                  const feature = response.features[0];
                  const geometry = feature.geometry;
                  if (feature.bbox) {
                    this.mapService.zoomToExtent(feature.bbox, {
                      mapIndex: this.mapIndex
                    });
                  } else if (geometry) {
                    if ((geometry as any).type == "Point") {
                      this.mapService.zoomToCoordinate(
                        (geometry as any).coordinates,
                        this.mapIndex,
                        16
                      );
                    }
                  }
                }
              });
            }
          }
        },
        error: () => {
          this.chatError.set(
            "Het antwoord ophalen is niet gelukt. Probeer het opnieuw."
          );
        }
      });
  }
}
