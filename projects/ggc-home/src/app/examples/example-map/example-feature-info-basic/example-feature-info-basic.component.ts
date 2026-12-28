import { Component, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { ExampleBasicAdvSwitchComponent } from "../../example-basic-adv-switch/example-basic-adv-switch.component";
import { GgcMapComponent, Webservice } from "@kadaster/ggc-map";
import { GgcFeatureInfoComponent } from "@kadaster/ggc-feature-info";
import { ComponentInfo } from "../../component-info.model";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import { Tags } from "../../tags.enum";

@Component({
  selector: "ggc-home-example-feature-info-basic",
  imports: [
    ExampleFormatComponent,
    ExampleBasicAdvSwitchComponent,
    GgcFeatureInfoComponent,
    GgcMapComponent
  ],
  templateUrl: "./example-feature-info-basic.component.html"
})
export class ExampleFeatureInfoBasicComponent
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/feature-info-basic",
    title: "Objectinformatie weergeven",
    introduction: "Toon informatie over geografische objecten op de kaart.",
    components: [Components.GGC_FEATURE_INFO],
    theme: [Themes.INFORMATIE_OP_KAART],
    tags: [Tags.OBJECTINFO],
    imageLocation:
      "code/examples/example-map/example-feature-info-basic/example-feature-info-basic.png"
  };
  urlComponentModule =
    "example-map/example-feature-info-basic/example-feature-info-basic.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/classes/feature-info_public-api.GgcFeatureInfo.html`;
  // DOCS-SKIP:END
  protected mapIndex = "featureInfoBasic";
  protected mapConfig: Webservice[];

  ngOnInit() {
    this.httpClient
      .get(
        "code/examples/example-map/example-feature-info-basic/kaartconfig.json"
      )
      .subscribe((data) => {
        this.mapConfig = data as Webservice[];
      });
  }
}
