import { Component, inject, OnInit, VERSION } from "@angular/core";
import { Highlight } from "ngx-highlightjs";
import { GgcDrawService, GgcMapComponent, Webservice } from "@kadaster/ggc-map";
import { NgClass } from "@angular/common";
import { GgcLegendComponent } from "@kadaster/ggc-legend";
import { SessionStorageService } from "../service/session-storage.service";
import { ActivatedRoute, Router } from "@angular/router";
import { createPlayground, type Playground } from "livecodes";
import {
  GgcSearchLocationComponent,
  SearchLocationOptions
} from "@kadaster/ggc-search-location";
import {
  DatasetSwitcherButton,
  DatasetSwitcherEvent,
  GgcDatasetSwitcherComponent,
  GgcDatasetTreeComponent,
  Theme
} from "@kadaster/ggc-dataset-tree";
import {
  GgcToolbarComponent,
  GgcToolbarItemComponent,
  GgcToolbarItemDrawComponent,
  GgcToolbarItemMeasureComponent,
  ToolbarItemComponentEvent
} from "@kadaster/ggc-toolbar";
import { DEFAULT_MAPINDEX } from "@kadaster/ggc-models";
import {
  CameraOptions,
  cameraOptionsTorentjeDenHaag,
  GgcViewerComponent,
  ViewerOptions,
  Webservice as Webservice3D
} from "@kadaster/ggc-map-3d";

@Component({
  selector: "ggc-home-quickstart",
  imports: [
    Highlight,
    GgcMapComponent,
    NgClass,
    GgcLegendComponent,
    GgcSearchLocationComponent,
    GgcDatasetTreeComponent,
    GgcDatasetSwitcherComponent,
    GgcToolbarComponent,
    GgcToolbarItemComponent,
    GgcToolbarItemMeasureComponent,
    GgcToolbarItemDrawComponent,
    GgcViewerComponent
  ],
  templateUrl: "./quickstart.component.html",
  styleUrl: "./quickstart.component.scss"
})
export class QuickstartComponent implements OnInit {
  currentStep = 1;
  angularVersion = VERSION.major;
  mapHtml = `<div style="height: 100vh;">
  <!-- De hoogte is nodig voor het tonen van de kaart -->
  <ggc-map [webServices]="webServices"></ggc-map>
</div>`;
  mapTypescript = `import { Component } from '@angular/core';
import { GgcMapComponent, Webservice } from '@kadaster/ggc-map';

@Component({
  selector: 'app-root',
  imports: [GgcMapComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly webServices = [
    {
      "url": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      "type": "wmts",
      "layers": [
        {
          "layerName": "standaard", // De naam van de laag uit de service, komt ook terug in de events (voor developer)
          "visible": true
        }
      ]
    }] as Webservice[];
}
`;

  legendHtml = `<div style="display:flex; height:100vh;">
  <div style="width:250px; overflow-y:auto; background:#f3f3f3; padding:10px;">
    <ggc-legend></ggc-legend>
  </div>

  <div style="flex:1;">
    <ggc-map [webServices]="webServices"></ggc-map>
  </div>
</div>`;

  legendTypescript = `import { Component } from '@angular/core';
import { GgcLegendComponent } from '@kadaster/ggc-legend';
import { GgcMapComponent, Webservice } from '@kadaster/ggc-map';

@Component({
  selector: 'app-root',
  imports: [GgcMapComponent, GgcLegendComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly webServices = [
    {
      "url": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      "type": "wmts",
      "layers": [
        {
          "title": "BRT achtergrond kaart Standaard (WMTS)", // Weergavenaam (voor de eindgebruiker)
          "activeLegend": {
            "legendUrl": "https://service.pdok.nl/lv/bgt/wmts/v1_0/standaardvisualisatie/legend.png"
          },
          "layerName": "standaard",
          "visible": true
        }
      ]
    }] as Webservice[];
}`;

  searchLocationHtml = `<ggc-search-location [searchLocationOptions]="searchLocationOptions"></ggc-search-location>
<div style="height:90vh;">
  <ggc-map [webServices]="webServices"></ggc-map>
</div>
`;

  searchLocationTypescript = `import { Component } from '@angular/core';
import { GgcMapComponent, Webservice } from '@kadaster/ggc-map';
import { GgcSearchLocationComponent, SearchLocationOptions } from '@kadaster/ggc-search-location';

@Component({
  selector: 'app-root',
  imports: [GgcMapComponent, GgcSearchLocationComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly webServices = [
    {
      "url": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      "type": "wmts",
      "layers": [
        {
          "layerName": "standaard",
          "visible": true
        }
      ]
    }] as Webservice[];

  protected readonly searchLocationOptions = {
    zoomToResult: true,
    markResult: true
  } as SearchLocationOptions;
}`;

  datasetTreeHtml = `<div style="display:flex; height:100vh;">
  <div style="width:250px; overflow-y:auto; background:#f3f3f3; padding:10px;">
    <ggc-dataset-tree
      [themes]="datasetTreeConfig"
      [expandTreeOnInit]="true"
    ></ggc-dataset-tree>
  </div>
  <div style="flex:1;">
    <ggc-map [webServices]="webServices"></ggc-map>
  </div>
</div>`;

  datasetTreeTypescript = `import { Component } from '@angular/core';
import { GgcDatasetTreeComponent, Theme } from '@kadaster/ggc-dataset-tree';
import { GgcMapComponent, Webservice } from '@kadaster/ggc-map';

@Component({
  selector: 'app-root',
  imports: [GgcMapComponent, GgcDatasetTreeComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly webServices = [
    {
      "url": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      "type": "wmts",
      "layers": [
        {
          "layerId": "brtAchtergrondkaartStandaard",
          "title": "BRT achtergrond kaart Standaard (WMTS)",
          "layerName": "standaard",
          "visible": true,
          "zIndex": -20
        }
      ]
    },
    {
      "url": "https://service.pdok.nl/kadaster/bestuurlijkegebieden/wms/v1_0",
      "type": "wms",
      "layers": [
        {
          "layerId": "provincies",
          "title": "Provincies",
          "layerName": "provinciegebied",
          "visible": false
        },
        {
          "layerId": "gemeenten",
          "title": "Gemeenten",
          "layerName": "gemeentegebied",
          "visible": true
        }
      ]
    }
  ] as Webservice[];

  protected readonly datasetTreeConfig = [
    {
      "themeName": "Achtergrond kaart",
      "datasets": [
        {
          "datasetName": "BRT Achtergrond",
          "services": [
            {
              "layers": [
                { "layerId": "brtAchtergrondkaartStandaard" }
              ]
            }
          ]
        }
      ]
    },
    {
      "themeName": "Een andere data verzameling",
      "datasets": [
        {
          "datasetName": "Bestuurlijke gebieden (wms)",
          "services": [
            {
              "layers": [
                { "layerId": "provincies" },
                { "layerId": "gemeenten" }
              ]
            }
          ]
        }
      ]
    }
  ] as Theme[];
}`;

  datasetSwitcherHtml = `<div style="display:flex; height:100vh;">
  <div style="width:250px; overflow-y:auto; background:#f3f3f3; padding:10px;">
    <ggc-dataset-switcher
    [themes]="datasetSwitcherConfig"
    [datasetSwitcherButtons]="datasetSwitcherButtons"
  ></ggc-dataset-switcher>
  </div>
  <div style="flex:1;">
    <ggc-map [webServices]="webServices"></ggc-map>
  </div>
</div>`;

  datasetSwitcherScss = `ggc-dataset-switcher ::ng-deep .ggc-ds-switcher-label {
  display: block;
  border-radius: 5px;
  border: solid 2px black;
  margin-left: 2.5rem;
}

ggc-dataset-switcher ::ng-deep .ggc-ds-switcher-label-img {
  display: none;
}

ggc-dataset-switcher ::ng-deep .ggc-ds-switcher-radio-button {
  top: unset;
  width: 24px;
  height: 24px;
  margin-top: 16px;
}

ggc-dataset-switcher ::ng-deep .ggc-ds-switcher-radio-button:first-child {
  margin-top: 26px;
}

ggc-dataset-switcher ::ng-deep .ggc-ds-switcher-label-txt {
  font-size: 1rem;
}`;

  datasetSwitcherTypescript = `import { Component } from '@angular/core';
import { GgcDatasetSwitcherComponent, DatasetSwitcherButton, Theme } from '@kadaster/ggc-dataset-tree';
import { GgcMapComponent, Webservice } from '@kadaster/ggc-map';

@Component({
  selector: 'app-root',
  imports: [GgcMapComponent, GgcDatasetSwitcherComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly webServices = [
    {
      "url": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      "type": "wmts",
      "layers": [
        {
          "layerId": "brt-achtergrondkaart-standaard",
          "title": "Standaard",
          "layerName": "standaard",
          "visible": true
        }
      ]
    },
    {
      "url": "https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0",
      "type": "wmts",
      "layers": [
        {
          "layerId": "luchtfoto_actueel_orthohr",
          "title": "Luchtfoto Actueel Ortho 8cm RGB",
          "layerName": "Actueel_orthoHR",
          "visible": false
        }
      ]
    }
  ] as Webservice[];

  protected readonly datasetSwitcherConfig = [
    {
      "themeName": "BRT-A standaard",
      "datasets": [
        {
          "datasetName": "BRT Achtergrondkaart",
          "services": [
            {
              "layers": [
                {
                  "layerId": "brt-achtergrondkaart-standaard"
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "themeName": "Luchtfoto",
      "datasets": [
        {
          "datasetName": "Luchtfoto",
          "services": [
            {
              "layers": [
                {
                  "layerId": "luchtfoto_actueel_orthohr"
                }
              ]
            }
          ]
        }
      ]
    }
  ] as Theme[];

  datasetSwitcherButtons: DatasetSwitcherButton[] = [
    {
      name: "BRT-A standaard",
      imageUrl:
        "-"
    },
    {
      name: "Luchtfoto",
      imageUrl:
        "-"
    }
  ];
}`;

  toolbarHtml = `  <ggc-toolbar class="toolbar-position">
    <!-- knop in de toolbar -->
    <ggc-toolbar-item
      icon="fas fa-ruler"
      (activeChanged)="changeMeasureState($event)"
      [title]="'Meten'"
    >
      <!-- submenu voor het toolbar item -->
      @if (measureActive) {
        <ggc-toolbar-item-measure
          stopIcon="fas fa-mouse-pointer"
          measureLineIcon="fas fa-ruler-horizontal"
          measurePolygonIcon="fas fa-ruler-combined"
          moveIcon="far fa-hand-paper"
          editIcon="fas fa-pencil-alt"
          deleteIcon="fas fa-eraser"
        ></ggc-toolbar-item-measure>
      }
    </ggc-toolbar-item>
    <ggc-toolbar-item
      icon="fas fa-pencil-alt"
      (activeChanged)="changeDrawState($event)"
      [title]="'Tekenen'"
    >
      @if (drawActive) {
        <ggc-toolbar-item-draw
          stopIcon="fas fa-mouse-pointer"
          drawIcon="fas fa-circle"
          drawLineIcon="fas fa-project-diagram"
          drawCircleIcon="far fa-dot-circle"
          drawRectangleIcon="far fa-square"
          drawPolygonIcon="fas fa-draw-polygon"
          deleteIcon="fas fa-trash-alt"
          moveIcon="far fa-hand-paper"
          editIcon="fas fa-pencil-alt"
        ></ggc-toolbar-item-draw>
      }
    </ggc-toolbar-item>
  </ggc-toolbar>
<div style="height:90vh;">
  <ggc-map [webServices]="webServices"></ggc-map>
</div>`;
  toolbarTypescript = `import { Component, inject } from '@angular/core';
import {
  GgcToolbarComponent,
  GgcToolbarItemComponent,
  GgcToolbarItemDrawComponent,
  GgcToolbarItemMeasureComponent,
  ToolbarItemComponentEvent
} from "@kadaster/ggc-toolbar";
import { DEFAULT_MAPINDEX } from "@kadaster/ggc-models";

import { GgcDrawService, GgcMapComponent, Webservice } from '@kadaster/ggc-map';

@Component({
  selector: 'app-root',
  imports: [GgcMapComponent, GgcToolbarComponent, GgcToolbarItemComponent, GgcToolbarItemMeasureComponent,
    GgcToolbarItemDrawComponent,],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly webServices = [
    {
      "url": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      "type": "wmts",
      "layers": [
        {
          "layerName": "standaard",
          "visible": true
        }
      ]
    }
  ] as Webservice[];

  protected measureActive = false;
  protected drawActive = false;

  private readonly drawService = inject(GgcDrawService);

  changeMeasureState(event: ToolbarItemComponentEvent) {
    this.measureActive = event.active;
    this.drawActive = false;
    this.drawService.stopDraw(DEFAULT_MAPINDEX);
  }

  changeDrawState(event: ToolbarItemComponentEvent) {
    this.drawActive = event.active;
    this.measureActive = false;
    this.drawService.stopDraw(DEFAULT_MAPINDEX);
  }
}`;

  bootstrapFontawesomeHtml = `<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
<link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.0.1/css/all.min.css" rel="stylesheet">`;

  map3DHtml = `<div style="height: 100vh;">
  <ggc-map-3d-viewer
    [viewerOptions]="viewerOptions"
    [cameraOptions]="cameraOptions"
    [hideLogo]="true"
    (ready)="onCesiumReady()"
    [webServices]="webServices"
  ></ggc-map-3d-viewer>
</div>`;
  map3DTypescript = `import { Component } from '@angular/core';
import {
  CameraOptions,
  cameraOptionsTorentjeDenHaag,
  GgcViewerComponent,
  ViewerOptions,
  Webservice
} from '@kadaster/ggc-map-3d';

@Component({
  selector: 'app-root',
  imports: [GgcViewerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected cameraOptions!: CameraOptions;
  protected webServices: Webservice[] = [];
  private readonly initialWebServices = [
    {
      "type": "3Dtiles",
      "url": "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1_0/collections/gebouwen/3dtiles",
      "layers": [
        {
          "title": "3D gebouwen",
          "layerId": "3d-buildings",
          "legendUrl": ""
        }
      ]
    },
    {
      "type": "3Dtiles",
      "url": "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1_0/collections/terreinen/3dtiles",
      "layers": [
        {
          "title": "3D terrein",
          "layerId": "3d-terrain",
          "legendUrl": ""
        }
      ]
    },
    {
      "type": "wmts",
      "url": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      "layers": [
        {
          "title": "Achtergrondkaart Grijs",
          "layerId": "wmts-brt-grijs",
          "layerName": "grijs",
          "legendUrl": "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/grijs/legend.png"
        }
      ]
    }] as Webservice[];

  protected viewerOptions: ViewerOptions = {
    elementId: "cesium-basic",
    terrainModelUrl:
      "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/digitaalterreinmodel/quantized-mesh",
    directionalLightOptions: {
      direction: "cameraDirection",
      intensity: 2.5
    }
  };

  public onCesiumReady() {
    this.webServices = this.initialWebServices;
    this.cameraOptions = cameraOptionsTorentjeDenHaag;
  }
}
`;

  cesiumAngularAssets = `{
  "glob": "**/*",
  "input": "node_modules/@cesium/engine/Source/Assets",
  "output": "/assets/cesium/Assets"
},
{
  "glob": "**/*",
  "input": "node_modules/@cesium/engine/Build/Workers",
  "output": "/assets/cesium/Workers"
},
{
  "glob": "**/*",
  "input": "node_modules/@cesium/engine/Source/Widget",
  "output": "/assets/cesium/Widget"
}`;

  cesiumAngularStyles = `"@cesium/widgets/Source/widgets.css"`;

  protected readonly webServices = [
    {
      url: "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      type: "wmts",
      layers: [
        {
          layerId: "brtAchtergrondkaartStandaard",
          title: "BRT achtergrond kaart Standaard (WMTS)",
          activeLegend: {
            legendUrl:
              "https://service.pdok.nl/lv/bgt/wmts/v1_0/standaardvisualisatie/legend.png"
          },
          layerName: "standaard",
          visible: true,
          zIndex: 1
        }
      ]
    }
  ] as Webservice[];

  protected readonly webServicesDatasetTree = [
    {
      url: "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      type: "wmts",
      layers: [
        {
          layerId: "brtAchtergrondkaartStandaard",
          title: "BRT achtergrond kaart Standaard (WMTS)",
          layerName: "standaard",
          visible: true,
          zIndex: -20
        }
      ]
    },
    {
      url: "https://service.pdok.nl/kadaster/bestuurlijkegebieden/wms/v1_0",
      type: "wms",
      layers: [
        {
          layerId: "provincies",
          title: "Provincies",
          layerName: "provinciegebied",
          visible: false
        },
        {
          layerId: "gemeenten",
          title: "Gemeenten",
          layerName: "gemeentegebied",
          visible: true
        }
      ]
    }
  ] as Webservice[];

  protected readonly datasetTreeConfig = [
    {
      themeName: "Achtergrond kaart",
      datasets: [
        {
          datasetName: "BRT Achtergrond",
          services: [
            {
              layers: [{ layerId: "brtAchtergrondkaartStandaard" }]
            }
          ]
        }
      ]
    },
    {
      themeName: "Een andere data verzameling",
      datasets: [
        {
          datasetName: "Bestuurlijke gebieden (wms)",
          services: [
            {
              layers: [{ layerId: "provincies" }, { layerId: "gemeenten" }]
            }
          ]
        }
      ]
    }
  ] as Theme[];

  protected readonly webServicesDatasetSwitcher = [
    {
      url: "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      type: "wmts",
      layers: [
        {
          layerId: "brt-achtergrondkaart-standaard",
          title: "Standaard",
          layerName: "standaard",
          visible: true
        }
      ]
    },
    {
      url: "https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0",
      type: "wmts",
      layers: [
        {
          layerId: "luchtfoto_actueel_orthohr",
          title: "Luchtfoto Actueel Ortho 8cm RGB",
          layerName: "Actueel_orthoHR",
          visible: false
        }
      ]
    }
  ] as Webservice[];

  protected readonly datasetSwitcherConfig = [
    {
      themeName: "BRT-A standaard",
      datasets: [
        {
          datasetName: "BRT Achtergrondkaart",
          services: [
            {
              layers: [
                {
                  layerId: "brt-achtergrondkaart-standaard"
                }
              ]
            }
          ]
        }
      ]
    },
    {
      themeName: "Luchtfoto",
      datasets: [
        {
          datasetName: "Luchtfoto",
          services: [
            {
              layers: [
                {
                  layerId: "luchtfoto_actueel_orthohr"
                }
              ]
            }
          ]
        }
      ]
    }
  ] as Theme[];

  protected datasetSwitcherButtons: DatasetSwitcherButton[] = [
    {
      name: "BRT-A standaard",
      imageUrl: "-"
    },
    {
      name: "Luchtfoto",
      imageUrl: "-"
    }
  ];

  protected measureActive = false;
  protected drawActive = false;
  protected playground: Playground | null = null;
  protected playgroundMessage = "";
  protected readonly searchLocationOptions = {
    zoomToResult: true,
    markResult: true
  } as SearchLocationOptions;

  protected cameraOptions!: CameraOptions;
  protected webServices3D: Webservice3D[] = [];
  protected readonly initialWebServices3D = [
    {
      type: "3Dtiles",
      url: "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1_0/collections/gebouwen/3dtiles",
      layers: [
        {
          title: "3D gebouwen",
          layerId: "3d-buildings",
          legendUrl: "",
          visible: true
        }
      ]
    },
    {
      type: "3Dtiles",
      url: "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1_0/collections/terreinen/3dtiles",
      layers: [
        {
          title: "3D terrein",
          layerId: "3d-terrain",
          legendUrl: "",
          visible: true
        }
      ]
    },
    {
      type: "wmts",
      url: "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?",
      layers: [
        {
          title: "Achtergrondkaart Grijs",
          layerId: "wmts-brt-grijs",
          layerName: "grijs",
          visible: true
        }
      ]
    }
  ] as Webservice3D[];

  protected viewerOptions: ViewerOptions = {
    elementId: "cesium-basic",
    terrainModelUrl:
      "https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/digitaalterreinmodel/quantized-mesh",
    directionalLightOptions: {
      direction: "cameraDirection",
      intensity: 2.5
    }
  };

  private readonly quickstartAnswer = `import '@angular/compiler';
import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { Component } from '@angular/core';
import { GgcMapComponent, Webservice } from '@kadaster/ggc-map';

@Component({
  selector: 'app-root',
  imports: [GgcMapComponent],
  template: \`
    <div style="height: 100vh;">
      <ggc-map [webServices]="webServices"></ggc-map>
    </div>
  \`
})
export class App {
  protected readonly webServices: Webservice[] = [
    {
      url: 'https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?',
      type: 'wmts',
      layers: [
        {
          layerName: 'standaard',
          visible: true
        }
      ]
    }
  ];
}

bootstrapApplication(App, { providers: [provideHttpClient()] })
  .catch((error) => console.error(error));`;

  private readonly sessionStorageService = inject(SessionStorageService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly drawService = inject(GgcDrawService);

  async ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      this.currentStep = +params["step"] || 1;
    });

    this.playground = await createPlayground("#container", {
      template: "angular",
      config: {
        markup: { language: "html", content: "<app-root></app-root>" },
        style: { language: "scss", content: "" },
        script: {
          language: "typescript",
          content: `import '@angular/compiler';
import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { Component } from '@angular/core';
// TODO: Voeg de import van GgcMapComponent en Webservice toe.

@Component({
  selector: 'app-root',
  imports: [
    // TODO: Voeg GgcMapComponent toe.
  ],
  template: \`
    <!-- TODO: Plaats hier de HTML uit stap 2. -->
  \`
})
export class App {
  // TODO: Voeg webServices met de kaartlaag toe.
}

bootstrapApplication(App, { providers: [provideHttpClient()] })
  .catch((error) => console.error(error));`
        },
        imports: {
          "@angular/compiler": "https://esm.sh/@angular/compiler@22.3.0",
          "@angular/core": "https://esm.sh/@angular/core@22.3.0",
          "@angular/common/http": "https://esm.sh/@angular/common@22.3.0/http",
          "@angular/platform-browser":
            "https://esm.sh/@angular/platform-browser@22.3.0",
          "@kadaster/ggc-map":
            "https://esm.sh/@kadaster/ggc-map@5.5.0?external=@angular/core,@angular/common,@angular/common/http,ol",
          ol: "https://unpkg.com/ol@10.9.0/index.js",
          "ol/": "https://unpkg.com/ol@10.9.0/",
          // Resolve extensionless imports to the same modules as OpenLayers' internal imports.
          ...Object.fromEntries(
            [
              "Feature",
              "Map",
              "Observable",
              "View",
              "control",
              "control/MousePosition",
              "events",
              "events/condition",
              "extent",
              "format",
              "format/GeoJSON",
              "format/WKT",
              "geom",
              "geom/LineString",
              "geom/Polygon",
              "has",
              "interaction",
              "interaction/Draw",
              "layer/Image",
              "layer/Tile",
              "layer/Vector",
              "layer/VectorTile",
              "proj",
              "proj/Projection",
              "source",
              "source/Cluster",
              "source/ImageWMS",
              "source/Vector",
              "source/VectorTile",
              "source/WMTS",
              "style",
              "style/Circle",
              "style/Fill",
              "style/Stroke",
              "style/Style",
              "tilegrid/TileGrid",
              "tilegrid/WMTS"
            ].map((module) => [
              `ol/${module}`,
              `https://unpkg.com/ol@10.9.0/${module}.js`
            ])
          ),
          rbush: "https://esm.sh/rbush@4",
          earcut: "https://esm.sh/earcut@3",
          geotiff: "https://esm.sh/geotiff@3",
          pbf: "https://esm.sh/pbf@4.0.1",
          zarrita: "https://esm.sh/zarrita@0.7"
        }
      }
    });
  }

  async vulVoorbeeldoplossingIn() {
    const playground = this.playground;
    if (!playground) {
      this.playgroundMessage =
        "De live editor is nog niet klaar. Probeer het zo opnieuw.";
      return;
    }

    this.playgroundMessage = "Bezig met het laden van de voorbeeldoplossing...";
    try {
      await playground.show("script");
      await playground.setConfig({
        activeEditor: "script",
        script: {
          language: "typescript",
          content: this.quickstartAnswer
        }
      });
      await playground.run();
      this.playgroundMessage =
        "De voorbeeldoplossing is ingevuld en uitgevoerd.";
    } catch (error) {
      console.error("De voorbeeldoplossing kon niet worden geladen.", error);
      this.playgroundMessage =
        "De voorbeeldoplossing kon niet worden geladen. Probeer het opnieuw.";
    }
  }

  goToMapLayerVoorbeelden() {
    this.sessionStorageService.removeSessionStorage();
    this.sessionStorageService.setSelectedThemes(["Kaartlagen"]);
    this.router.navigate(["/example-index"]);
  }

  goToLegendVoorbeelden() {
    this.sessionStorageService.removeSessionStorage();
    this.sessionStorageService.setSelectedThemes(["Legenda"]);
    this.router.navigate(["/example-index"]);
  }

  goToZoekenVoorbeelden() {
    this.sessionStorageService.removeSessionStorage();
    this.sessionStorageService.setSelectedThemes(["Zoeken"]);
    this.router.navigate(["/example-index"]);
  }

  goToDatasetTreeVoorbeelden() {
    this.sessionStorageService.removeSessionStorage();
    this.sessionStorageService.setSelectedComponents(["ggc-dataset-tree"]);
    this.router.navigate(["/example-index"]);
  }

  goToDatasetSwitcherVoorbeelden() {
    this.sessionStorageService.removeSessionStorage();
    this.sessionStorageService.setSelectedComponents(["ggc-dataset-switcher"]);
    this.router.navigate(["/example-index"]);
  }

  goToToolbarVoorbeelden() {
    this.sessionStorageService.removeSessionStorage();
    this.sessionStorageService.setSelectedThemes(["Werkbalk"]);
    this.router.navigate(["/example-index"]);
  }

  goTo3DMapVoorbeelden() {
    this.sessionStorageService.removeSessionStorage();
    this.sessionStorageService.setSelected2D3D(["3d"]);
    this.router.navigate(["/example-index"]);
  }

  changeMeasureState(event: ToolbarItemComponentEvent) {
    this.measureActive = event.active;
    this.drawActive = false;
    this.drawService.stopDraw(DEFAULT_MAPINDEX);
  }

  changeDrawState(event: ToolbarItemComponentEvent) {
    this.drawActive = event.active;
    this.measureActive = false;
    this.drawService.stopDraw(DEFAULT_MAPINDEX);
  }

  navigeerNaarHoofdstuk(step: number) {
    this.router.navigate([], {
      queryParams: { step },
      queryParamsHandling: "merge"
    });
  }

  volgendeHoofdstuk() {
    this.router.navigate([], {
      queryParams: { step: this.currentStep + 1 },
      queryParamsHandling: "merge"
    });

    const h2Elements = document.querySelectorAll("h2");
    if (h2Elements.length >= 1) {
      const secondH2 = h2Elements[0] as HTMLElement;

      secondH2.setAttribute("tabindex", "-1"); // nodig als h2 niet focusbaar is
      secondH2.focus();
      secondH2.scrollIntoView({ behavior: "smooth" });
    }
  }

  logSwitchEvent(datasetSwitcherEvent: DatasetSwitcherEvent) {
    console.log(datasetSwitcherEvent);
  }

  onCesiumReady() {
    this.webServices3D = this.initialWebServices3D;
    this.cameraOptions = cameraOptionsTorentjeDenHaag;
  }
}
