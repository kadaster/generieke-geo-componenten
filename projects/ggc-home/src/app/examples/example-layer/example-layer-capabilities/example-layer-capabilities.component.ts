import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal
} from "@angular/core";
import { ExampleFormatComponent } from "../../example-format/example-format.component";
import { GgcMapComponent, GgcMapService, Webservice } from "@kadaster/ggc-map";
import {
  MapComponentEvent,
  MapComponentEventTypes
} from "@kadaster/ggc-models";
import { ComponentInfo } from "../../component-info.model";
import { Components } from "../../components.enum";
import { Themes } from "../../themes.enum";
import { Tags } from "../../tags.enum";

@Component({
  imports: [ExampleFormatComponent, GgcMapComponent],
  templateUrl: "./example-layer-capabilities.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExampleLayerCapabilitiesComponent
  extends ExampleFormatComponent
  implements OnInit
{
  // DOCS-SKIP:START
  readonly componentInfo: ComponentInfo = {
    route: "/layer-capabilities",
    title: "Automatisch specifieke kaartlagen laden (WMS)",
    introduction:
      "Laad automatisch specifieke kaartlagen uit de capabilities van een WMS " +
      "service d.m.v. includeLayers.",
    components: [Components.GGC_MAP],
    theme: [Themes.KAARTLAGEN],
    tags: [Tags.LAYER, Tags.DATASET],
    imageLocation:
      "code/examples/example-layer/example-layer-capabilities/example-layer-capabilities.png"
  };
  urlComponentModule =
    "example-layer/example-layer-capabilities/example-layer-capabilities.component.ts";
  tsDocsUrl = `${document.baseURI}tsdocs/types/ggc-map_src_public-api.Webservice.html`;
  // DOCS-SKIP:END

  protected readonly mapConfig = signal<Webservice[]>([]);

  private readonly mapService = inject(GgcMapService);

  ngOnInit() {
    this.httpClient
      .get<Webservice[]>(
        "code/examples/example-layer/example-layer-capabilities/kaartconfig.json"
      )
      .subscribe((webservices) => {
        this.mapConfig.set(webservices);
      });
  }

  protected onMapEvent(mapComponentEvent: MapComponentEvent) {
    if (mapComponentEvent.type === MapComponentEventTypes.MAPINITIALIZED) {
      this.mapService.getMap(mapComponentEvent.mapIndex).getView().setZoom(12);
    }
  }
}
