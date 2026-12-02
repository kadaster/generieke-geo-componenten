import type { Config } from "livecodes";

export function createDatasetTreeTemplatesLivecodesConfig(
  exampleHtml: string,
  mapConfig: string,
  datasetTreeConfig: string
): Partial<Config> {
  const openLayersVersion = "10.9.0";
  const ggcMapVersion = "5.5.0";
  const ggcDatasetTreeVersion = "5.1.0";
  const ggcModelsVersion = "5.2.0";
  const imports: Record<string, string> = {
    "@kadaster/ggc-map": `https://esm.sh/@kadaster/ggc-map@${ggcMapVersion}?deps=ol@${openLayersVersion}`,
    "@kadaster/ggc-dataset-tree": `https://esm.sh/@kadaster/ggc-dataset-tree@${ggcDatasetTreeVersion}?deps=@kadaster/ggc-map@${ggcMapVersion},ol@${openLayersVersion}`,
    "@kadaster/ggc-models": `https://esm.sh/@kadaster/ggc-models@${ggcModelsVersion}`
  };
  const inlineTemplate = exampleHtml
    .replaceAll("\\", "\\\\")
    .replaceAll("`", "\\`")
    .replaceAll("${", "\\${");

  return {
    imports,
    editor: "codejar",
    markup: {
      language: "html",
      content: "<app>Bezig met laden...</app>"
    },
    style: {
      language: "css",
      content: `.map-container { height: 50vh; min-height: 400px; }
ggc-map { display: block; height: 100%; }
.dataset-tree-container { border: 1px solid gray; padding: 5px; }
.ggc-dt-ds-label {
  border-radius: 3px;
  color: white;
  padding: 2px 6px;
  margin-left: 0.5em;
  font-size: 14px;
  float: right;
}
.ggc-dt-ds-label:hover { font-weight: bold; }
.ggc-dt-ds-label.WMS { background-color: #407356; }
.ggc-dt-ds-label.GeoJSON { background-color: #404473; }
.ggc-dt-ds-label.WMTS { background-color: #73405e; }
.ggc-dt-info { text-decoration: none; }
.layer-label-inactive { cursor: pointer; }`
    },
    stylesheets: [
      "https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css",
      "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css",
      `https://cdn.jsdelivr.net/npm/ol@${openLayersVersion}/ol.css`
    ],
    script: {
      language: "typescript",
      content: `import "@angular/compiler";
import { ChangeDetectorRef, Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { provideHttpClient } from "@angular/common/http";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  GgcLayerService,
  GgcMapComponent,
  GgcMapService,
  type Webservice
} from "@kadaster/ggc-map";
import {
  DatasetLabelTemplateDirective,
  DatasetTreeMapConnectService,
  GgcDatasetTreeComponent,
  LayerLabelTemplateDirective,
  type Dataset,
  type Theme
} from "@kadaster/ggc-dataset-tree";
import { ViewerType } from "@kadaster/ggc-models";

@Component({
  selector: "app",
  imports: [
    FormsModule,
    GgcMapComponent,
    GgcDatasetTreeComponent,
    DatasetLabelTemplateDirective,
    LayerLabelTemplateDirective
  ],
  template: \`
${inlineTemplate}
  \`
})
class App {
  protected readonly mapIndex = "example-dataset-tree-templates";
  protected readonly mapConfig: Webservice[] = ${mapConfig};
  protected readonly datasetTreeConfig: Theme[] = ${datasetTreeConfig};
  private readonly datasetTypeCache = new Map<string, string>();
  private readonly connectService = inject(DatasetTreeMapConnectService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly layerService = inject(GgcLayerService);
  private readonly mapService = inject(GgcMapService);

  protected getTypeOfDataset(dataset: Dataset): string {
    const firstLayerId = dataset.services[0]?.layers?.[0]?.layerId;
    if (!firstLayerId) {
      throw new Error("layers object is empty, cannot determine type of dataset");
    }

    const cachedType = this.datasetTypeCache.get(firstLayerId);
    if (cachedType) {
      return cachedType;
    }

    this.datasetTypeCache.set(firstLayerId, "loading");
    void this.connectService
      .getTypeOfLayer(firstLayerId, this.mapIndex, ViewerType.TWEE_D)
      .then((type) => {
        this.datasetTypeCache.set(firstLayerId, type.toUpperCase());
        this.changeDetectorRef.markForCheck();
      });

    return "loading";
  }

  protected getEnabled(layerId: string): boolean | undefined {
    return this.layerService.getEnabled(layerId, this.mapIndex);
  }

  protected getTitle(layerId: string): string | undefined {
    return this.layerService.getTitle(layerId, this.mapIndex);
  }

  protected zoomToVisible(layerId: string): void {
    const map = this.mapService.getMap(this.mapIndex);
    let layerResolution = map.getView().getResolution();
    const layerConfig = this.layerService.getLayerConfig(
      layerId,
      this.mapIndex
    );

    if (!layerResolution || !layerConfig) {
      return;
    }

    const maxResolution = layerConfig.maxResolution;
    const minResolution = layerConfig.minResolution;
    if (maxResolution && layerResolution >= maxResolution) {
      layerResolution = maxResolution * 0.99;
    }
    if (minResolution && layerResolution < minResolution) {
      layerResolution = minResolution * 1.01;
    }

    map.getView().setResolution(layerResolution);
  }
}

bootstrapApplication(App, { providers: [provideHttpClient()] })
  .catch(console.error);`
    },
    activeEditor: "script",
    customSettings: {
      typescript: { experimentalDecorators: true }
    }
  };
}
