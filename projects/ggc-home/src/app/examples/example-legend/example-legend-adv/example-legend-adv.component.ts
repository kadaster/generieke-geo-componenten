import { Component, inject, OnInit, signal } from "@angular/core";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { ExampleBasicAdvSwitchComponent } from "../../example-basic-adv-switch/example-basic-adv-switch.component";
import { GgcMapComponent, Webservice } from "@kadaster/ggc-map";
import { GgcLegendComponent, GgcLegendService } from "@kadaster/ggc-legend";
import { ComponentInfo } from "../../component-info.model";
import { FormsModule } from "@angular/forms";
import { Components } from "../../components.enum";
import { Tags } from "../../tags.enum";

@Component({
  selector: "ggc-home-example-legend-adv",
  imports: [
    ExampleFormatComponent,
    ExampleBasicAdvSwitchComponent,
    GgcMapComponent,
    GgcLegendComponent,
    FormsModule
  ],
  templateUrl: "./example-legend-adv.component.html",
  styleUrl: "./example-legend-adv.component.scss"
})
export class ExampleLegendAdvComponent
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/legend-advanced",
    title: "Legenda weergeven (uitgebreid)",
    introduction: "Toon de legenda van één of meer kaartlagen.",
    components: [Components.GGC_LEGEND],
    theme: [],
    tags: [Tags.LEGEND],
    imageLocation:
      "code/examples/example-legend/example-legend-basic/example-legend-basic.png"
  };
  urlComponentModule =
    "example-legend/example-legend-adv/example-legend-adv.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/classes/ggc-legend_src_public-api.GgcLegendComponent.html`;
  // DOCS-SKIP:END
  mapIndex = "example-legend-adv";
  mapConfig: Webservice[];
  // Custom icons
  protected iconCollapsed = "fa-solid fa-caret-right";
  protected iconExpanded = "fa-solid fa-caret-down";
  protected collapsable = true;
  protected showLegendsName = true;
  protected alwaysEnableLegends = signal(false);

  protected showEmptyLegendMessage = true;
  protected emptyLegendMessage = "Er is geen legenda voor deze laag";

  private readonly legendService = inject(GgcLegendService);

  ngOnInit() {
    this.httpClient
      .get("code/examples/example-legend/example-legend-adv/kaartconfig.json")
      .subscribe((data) => {
        this.mapConfig = data as Webservice[];
      });
  }

  protected collapseAll() {
    this.legendService.collapseAllLegends(this.mapIndex);
  }

  protected expandAll() {
    this.legendService.expandAllLegends(this.mapIndex);
  }

  toggleAlwaysEnableLegends() {
    this.alwaysEnableLegends.update((value) => !value);
  }
}
