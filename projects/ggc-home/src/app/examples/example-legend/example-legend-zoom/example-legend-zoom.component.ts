import { Component, OnInit } from "@angular/core";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { GgcMapComponent, Webservice } from "@kadaster/ggc-map";
import { GgcLegendComponent } from "@kadaster/ggc-legend";
import { ComponentInfo } from "../../component-info.model";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import { Tags } from "../../tags.enum";
import { createPlayground, type Config } from "livecodes";

@Component({
  selector: "ggc-home-example-legend-zoom",
  imports: [ExampleFormatComponent, GgcMapComponent, GgcLegendComponent],
  templateUrl: "./example-legend-zoom.component.html",
  styleUrl: "./example-legend-zoom.component.scss"
})
export class ExampleLegendZoomComponent
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/legend-basic",
    title: "Legenda weergeven",
    introduction: "Toon de legenda van één of meer kaartlagen.",
    components: [Components.GGC_LEGEND],
    theme: [Themes.LEGENDA],
    tags: [Tags.LEGEND, Tags.ZOOM],
    imageLocation:
      "code/examples/example-legend/example-legend-zoom/example-legend-zoom.png"
  };
  urlComponentModule =
    "example-legend/example-legend-zoom/example-legend-zoom.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/classes/ggc-legend_src_public-api.GgcLegendComponent.html`;
  // DOCS-SKIP:END
  mapIndex = "example-legend-zoom";
  mapConfig: Webservice[];

  ngOnInit() {
    this.httpClient
      .get("code/examples/example-legend/example-legend-zoom/kaartconfig.json")
      .subscribe((data) => {
        this.mapConfig = data as Webservice[];
      });

    const config = {
      markup: {
        language: "html",
        content: "<app>Bezig met laden...</app>"
      },
      style: {
        language: "css",
        content: "body { color: blue; }"
      },
      script: {
        language: "typescript",
        content: `import "@angular/compiler";
import { Component } from "@angular/core";
import { provideHttpClient } from "@angular/common/http";
import { bootstrapApplication } from "@angular/platform-browser";
import { GgcLegendComponent } from "@kadaster/ggc-legend";

@Component({
  selector: "app",
  imports: [GgcLegendComponent],
  template: '<h1>Legenda</h1><ggc-legend [autoConnect]="false" [legends]="legends" />'
})
class App {
  legends = [{
    name: "Terugmeldingen",
    expanded: true,
    layerLegends: [{
      layerId: "terugmeldingen",
      layerEnabled: true,
      legend: {
        legendUrl: "https://service.pdok.nl/brt/terugmeldingen/wms/v1_0/legend/brtterugmeldingen/brtterugmeldingen:terugmeldingen.png"
      }
    }]
  }];
}

bootstrapApplication(App, { providers: [provideHttpClient()] })
  .catch(console.error);`
      },
      activeEditor: "script",
      customSettings: {
        typescript: { experimentalDecorators: true }
      }
    } satisfies Partial<Config>;

    createPlayground("#container", {
      template: "angular",
      config
    });
  }
}
