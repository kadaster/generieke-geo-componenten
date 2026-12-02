import { Component, computed, ViewEncapsulation } from "@angular/core";
import { ComponentInfo } from "../../component-info.model";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import {
  CameraOptions,
  cameraOptionsTorentjeDenHaag,
  GgcControlsComponent,
  GgcViewerComponent,
  ViewerOptions,
  Webservice
} from "@kadaster/ggc-map-3d";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { httpResource } from "@angular/common/http";
import { Tags } from "../../tags.enum";
import type { LivecodesConfigFactory } from "../../example-format/livecodes/livecodes.component";
import { create3dBasicLivecodesConfig } from "./example-3d-basic.livecodes";

@Component({
  selector: "ggc-home-example-3d-basic",
  templateUrl: "./example-3d-basic.component.html",
  styleUrl: "./example-3d-basic.component.scss",
  imports: [GgcViewerComponent, GgcControlsComponent, ExampleFormatComponent],
  encapsulation: ViewEncapsulation.None
})
export class Example3dBasicComponent {
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/example-3d-basic",
    title: "3D kaart tonen",
    introduction: "Toon een 3D kaart.",
    components: [Components.GGC_3D],
    theme: [Themes.KAARTLAGEN],
    tags: [Tags.DRIED],
    imageLocation:
      "code/examples/example-3d/example-3d-basic/example-3d-basic.png"
  };

  urlComponentModule =
    "example-3d/example-3d-basic/example-3d-basic.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/modules/ggc-map_src_public-api.html`;
  // DOCS-SKIP:END

  protected hideLogo = false;
  protected readonly cameraOptions: CameraOptions =
    cameraOptionsTorentjeDenHaag;
  protected viewerOptions: ViewerOptions = {
    elementId: "cesium-basic",
    terrainModelUrl:
      "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/digitaalterreinmodel/quantized-mesh",
    directionalLightOptions: {
      direction: "cameraDirection",
      intensity: 2.5
    }
  };
  protected kaartConfig =
    "code/examples/example-3d/example-3d-basic/kaartconfig.json";

  protected readonly webServicesResource = httpResource<Webservice[]>(
    () => this.kaartConfig
  );

  protected readonly livecodesConfigFactory = computed<
    LivecodesConfigFactory | undefined
  >(() => {
    const webServicesResource = this.webServicesResource;
    if (!webServicesResource.hasValue()) {
      return undefined;
    }

    const mapConfig = JSON.stringify(webServicesResource.value(), null, 2);
    return (exampleHtml) =>
      create3dBasicLivecodesConfig(exampleHtml, mapConfig);
  });

  protected toggleHideLogo() {
    this.hideLogo = !this.hideLogo;
  }
}
