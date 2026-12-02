import type { Config } from "livecodes";

export function create3dBasicLivecodesConfig(
  exampleHtml: string,
  mapConfig: string
): Partial<Config> {
  const cesiumVersion = "1.134.0";
  const engineVersion = "21.0.1";
  const widgetsVersion = "13.2.1";
  const modelsVersion = "5.2.0";
  const map3dVersion = "5.0.1";
  const imports: Record<string, string> = {
    "@kadaster/ggc-map-3d": `https://esm.sh/@kadaster/ggc-map-3d@${map3dVersion}?deps=@cesium/engine@${engineVersion},@cesium/widgets@${widgetsVersion},@kadaster/ggc-models@${modelsVersion}`,
    "@cesium/engine": `https://esm.sh/@cesium/engine@${engineVersion}`,
    "@cesium/widgets": `https://esm.sh/@cesium/widgets@${widgetsVersion}?deps=@cesium/engine@${engineVersion}`,
    "@kadaster/ggc-models": `https://esm.sh/@kadaster/ggc-models@${modelsVersion}`,
    jsonschema: "https://esm.sh/jsonschema@1.5.0",
    url: "https://esm.sh/url@0.11.4"
  };
  const livecodesHtml = exampleHtml.replace(
    /\[webServices\]="\s*webServicesResource\.hasValue\(\)\s*\?\s*webServicesResource\.value\(\)\s*:\s*undefined\s*"/,
    '[webServices]="mapConfig"'
  );
  const inlineTemplate = livecodesHtml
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
      content: `.map-container { height: 50vh; min-height: 400px; max-height: 600px; overflow: hidden; position: relative; }
ggc-map-3d-viewer { display: block; height: 100%; }
.row { display: flex; }
.hide-logo-button { margin: 20px 0; }`
    },
    stylesheets: [
      "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css",
      "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css",
      `https://cdn.jsdelivr.net/npm/cesium@${cesiumVersion}/Build/Cesium/Widgets/widgets.css`
    ],
    script: {
      language: "typescript",
      hiddenContent: `import "@angular/compiler";
import { provideHttpClient } from "@angular/common/http";
import { bootstrapApplication } from "@angular/platform-browser";
import { buildModuleUrl } from "@cesium/engine";

buildModuleUrl.setBaseUrl("https://cdn.jsdelivr.net/npm/cesium@${cesiumVersion}/Build/Cesium/");

{{__livecodes_editor_content__}}

bootstrapApplication(App, { providers: [provideHttpClient()] })
  .catch(console.error);`,
      content: `import { Component } from "@angular/core";
import {
  cameraOptionsTorentjeDenHaag,
  GgcControlsComponent,
  GgcViewerComponent,
  type CameraOptions,
  type ViewerOptions,
  type Webservice
} from "@kadaster/ggc-map-3d";

@Component({
  selector: "app",
  imports: [GgcControlsComponent, GgcViewerComponent],
  template: \`
${inlineTemplate}
  \`
})
class App {
  protected hideLogo = false;
  protected readonly cameraOptions: CameraOptions =
    cameraOptionsTorentjeDenHaag;
  protected readonly viewerOptions: ViewerOptions = {
    elementId: "livecodes-cesium-basic",
    terrainModelUrl:
      "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/digitaalterreinmodel/quantized-mesh",
    directionalLightOptions: {
      direction: "cameraDirection",
      intensity: 2.5
    }
  };
  protected readonly mapConfig: Webservice[] = ${mapConfig};

  protected toggleHideLogo(): void {
    this.hideLogo = !this.hideLogo;
  }
}`
    },
    activeEditor: "script",
    customSettings: {
      typescript: { experimentalDecorators: true }
    }
  };
}
