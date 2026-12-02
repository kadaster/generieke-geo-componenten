import type { Config } from "livecodes";
import polygonExamples from "./example-polygons.json";
import mapConfig from "./kaartconfig.json";

export function createConversionLivecodesConfig(
  exampleHtml: string,
  baseUrl: string
): Partial<Config> {
  const openLayersVersion = "10.9.0";
  const ggcMapVersion = "5.5.0";
  const ggcConversionVersion = "5.0.0";
  const ggcModelsVersion = "5.2.0";
  const inlineTemplate = exampleHtml
    .replace(/href="(\/assets\/conversion\/[^"]+)"/g, (_, path: string) => {
      const fileUrl = new URL(path, baseUrl);
      return `href="${fileUrl.href}" target="_blank" rel="noopener noreferrer"`;
    })
    .replaceAll("\\", "\\\\")
    .replaceAll("`", "\\`")
    .replaceAll("${", "\\${");

  return {
    imports: {
      "@kadaster/ggc-map": `https://esm.sh/@kadaster/ggc-map@${ggcMapVersion}?deps=ol@${openLayersVersion}`,
      "@kadaster/ggc-conversion": `https://esm.sh/@kadaster/ggc-conversion@${ggcConversionVersion}?deps=@kadaster/ggc-map@${ggcMapVersion},ol@${openLayersVersion}`,
      "@kadaster/ggc-models": `https://esm.sh/@kadaster/ggc-models@${ggcModelsVersion}`,
      "ol/format/GeoJSON": `https://esm.sh/ol@${openLayersVersion}/format/GeoJSON`
    },
    editor: "codejar",
    markup: {
      language: "html",
      content: "<app>Bezig met laden...</app>"
    },
    style: {
      language: "css",
      content: `.map-container { height: 50vh; min-height: 400px; max-height: 600px; }
ggc-map { display: block; height: 100%; }`
    },
    stylesheets: [
      "https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css",
      `https://cdn.jsdelivr.net/npm/ol@${openLayersVersion}/ol.css`
    ],
    script: {
      language: "typescript",
      content: `import "@angular/compiler";
import { Component, inject } from "@angular/core";
import { provideHttpClient } from "@angular/common/http";
import { bootstrapApplication } from "@angular/platform-browser";
import { GgcConversionService } from "@kadaster/ggc-conversion";
import { GgcMapComponent, GgcMapService, type Webservice } from "@kadaster/ggc-map";
import { MapComponentEventTypes, type MapComponentEvent } from "@kadaster/ggc-models";
import GeoJSON from "ol/format/GeoJSON";

@Component({
  selector: "app",
  imports: [GgcMapComponent],
  template: \`
${inlineTemplate}
  \`
})
class App {
  protected readonly mapConfig: Webservice[] = ${JSON.stringify(mapConfig, null, 2)};
  private readonly mapService = inject(GgcMapService);
  private readonly conversionService = inject(GgcConversionService);

  protected onMapEvent(event: MapComponentEvent): void {
    if (event.type === MapComponentEventTypes.MAPINITIALIZED) {
      const polygonExamples = ${JSON.stringify(polygonExamples)};
      const features = new GeoJSON().readFeatures(polygonExamples).slice(0, 5);
      this.mapService.addFeaturesToHighlightLayer(features);
    }
  }

  protected onFileInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement) || !event.target.files) {
      return;
    }

    for (const file of Array.from(event.target.files)) {
      void this.conversionService.convertToFeatures(file).then(
        (features) => this.mapService.addFeaturesToHighlightLayer(features),
        (error: unknown) => console.error("Bestand kon niet worden geconverteerd:", file.name, error)
      );
    }
  }

  protected downloadGeoJson(): void {
    this.download("geojson");
  }

  protected downloadGML(): void {
    this.download("gml");
  }

  private download(format: "geojson" | "gml"): void {
    const features = this.mapService.getExtraLayer("highlight")?.getSource()?.getFeatures();
    if (!features) {
      console.error("De kaartlaag is nog niet beschikbaar.");
      return;
    }

    const filename = \`feature.\${format}\`;
    const file = format === "geojson"
      ? this.conversionService.convertFeaturesToGeoJson(features, filename)
      : this.conversionService.convertFeaturesToGML(features, filename);
    const fileUrl = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.download = file.name;
    link.href = fileUrl;
    link.click();
    setTimeout(() => URL.revokeObjectURL(fileUrl), 0);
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
