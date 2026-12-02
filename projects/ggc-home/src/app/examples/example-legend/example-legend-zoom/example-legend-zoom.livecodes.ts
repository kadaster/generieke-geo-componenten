import type { Config } from "livecodes";

export function createLegendZoomLivecodesConfig(
  exampleHtml: string,
  kaartconfig: string
): Partial<Config> {
  const openLayersVersion = "10.9.0";
  const ggcMapVersion = "5.5.0";
  const ggcLegendVersion = "5.0.1";
  const imports: Record<string, string> = {
    "@kadaster/ggc-map": `https://esm.sh/@kadaster/ggc-map@${ggcMapVersion}?deps=ol@${openLayersVersion}`,
    "@kadaster/ggc-legend": `https://esm.sh/@kadaster/ggc-legend@${ggcLegendVersion}?deps=@kadaster/ggc-map@${ggcMapVersion},ol@${openLayersVersion}`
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
.legend-container { border: 1px solid gray; padding: 5px; }`
    },
    stylesheets: [
      "https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css",
      `https://cdn.jsdelivr.net/npm/ol@${openLayersVersion}/ol.css`
    ],
    script: {
      language: "typescript",
      content: `import "@angular/compiler";
import { Component } from "@angular/core";
import { provideHttpClient } from "@angular/common/http";
import { bootstrapApplication } from "@angular/platform-browser";
import { GgcLegendComponent } from "@kadaster/ggc-legend";
import { GgcMapComponent, type Webservice } from "@kadaster/ggc-map";

@Component({
  selector: "app",
  imports: [GgcLegendComponent, GgcMapComponent],
  template: \`
    <div class="row">
${inlineTemplate}
    </div>
  \`
})
class App {
  mapConfig: Webservice[] = ${kaartconfig};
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
