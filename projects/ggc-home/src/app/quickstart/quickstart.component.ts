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

interface QuickstartExercise {
  markup: string;
  style: string;
  todoCode: string;
  solution: string;
}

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
          "layerId": "brtAchtergrondkaartStandaard",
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

  private readonly componentStyles = `@import url("https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css");
@import url("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.0.1/css/all.min.css");`;
  private readonly cesiumStyles = `@import url("https://cdn.jsdelivr.net/npm/@cesium/widgets@13.2.1/Source/widgets.css");`;

  private createTodoCode(todo: string, step: number): string {
    return `import '@angular/compiler';
import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { Component } from '@angular/core';
// TODO: ${todo}

@Component({
  selector: 'app-root',
  imports: [
    // TODO: Voeg de benodigde componenten toe.
  ],
  template: \`
    <!-- TODO: Plaats hier de HTML uit stap ${step}. -->
  \`
})
export class App {
  // TODO: Voeg de configuratie uit stap ${step} toe.
}

bootstrapApplication(App, { providers: [provideHttpClient()] })
  .catch((error) => console.error(error));`;
  }

  private createRunnableCode(
    componentCode: string,
    componentHtml: string
  ): string {
    const inlineComponentCode = componentCode
      .replace(
        "templateUrl: './app.html'",
        `template: \`\n${componentHtml}\n\``
      )
      .replace(/,\n {2}styleUrl: '\.\/app\.(?:scss|css)'/, "");

    return `import '@angular/compiler';
import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';

${inlineComponentCode}

bootstrapApplication(App, { providers: [provideHttpClient()] })
  .catch((error) => console.error(error));`;
  }

  private getQuickstartExercise(step: number): QuickstartExercise | null {
    const markup = "<app-root></app-root>";

    switch (step) {
      case 2:
        return {
          markup,
          style: "",
          todoCode: this.createTodoCode(
            "Voeg de import van GgcMapComponent en Webservice toe.",
            step
          ),
          solution: this.quickstartAnswer
        };
      case 3:
        return {
          markup,
          style: "",
          todoCode: this.createTodoCode(
            "Importeer GgcMapComponent, Webservice en GgcLegendComponent.",
            step
          ),
          solution: this.createRunnableCode(
            this.legendTypescript,
            this.legendHtml
          )
        };
      case 4:
        return {
          markup,
          style: this.componentStyles,
          todoCode: this.createTodoCode(
            "Importeer GgcMapComponent, Webservice, GgcSearchLocationComponent en SearchLocationOptions.",
            step
          ),
          solution: this.createRunnableCode(
            this.searchLocationTypescript,
            this.searchLocationHtml
          )
        };
      case 5:
        return {
          markup,
          style: this.componentStyles,
          todoCode: this.createTodoCode(
            "Importeer GgcMapComponent, Webservice, GgcDatasetTreeComponent en Theme.",
            step
          ),
          solution: this.createRunnableCode(
            this.datasetTreeTypescript,
            this.datasetTreeHtml
          )
        };
      case 6:
        return {
          markup,
          style: `${this.componentStyles}

/* TODO: Voeg de SCSS voor de dataset-switcher uit stap 6 toe. */`,
          todoCode: this.createTodoCode(
            "Importeer GgcMapComponent, Webservice, GgcDatasetSwitcherComponent, Theme en DatasetSwitcherButton.",
            step
          ),
          solution: this.createRunnableCode(
            this.datasetSwitcherTypescript,
            this.datasetSwitcherHtml
          )
        };
      case 7:
        return {
          markup,
          style: this.componentStyles,
          todoCode: this.createTodoCode(
            "Importeer de toolbar-componenten, GgcDrawService, DEFAULT_MAPINDEX en Webservice.",
            step
          ),
          solution: this.createRunnableCode(
            this.toolbarTypescript,
            this.toolbarHtml
          )
        };
      case 8:
        return {
          markup,
          style: this.cesiumStyles,
          todoCode: this.createTodoCode(
            "Importeer GgcViewerComponent, Webservice, ViewerOptions, CameraOptions en cameraOptionsTorentjeDenHaag.",
            step
          ),
          solution: this.createRunnableCode(
            this.map3DTypescript,
            this.map3DHtml
          )
        };
      default:
        return null;
    }
  }

  private readonly playgroundImports: Record<string, string> = {
    "@angular/compiler": "https://esm.sh/@angular/compiler@22.3.0",
    "@angular/core": "https://esm.sh/@angular/core@22.3.0",
    "@angular/core/rxjs-interop":
      "https://esm.sh/@angular/core@22.3.0/rxjs-interop",
    "@angular/common":
      "https://esm.sh/@angular/common@22.3.0?external=@angular/core",
    "@angular/common/http": "https://esm.sh/@angular/common@22.3.0/http",
    "@angular/cdk":
      "https://esm.sh/@angular/cdk@22.3.0?external=@angular/core,@angular/common",
    "@angular/cdk/listbox":
      "https://esm.sh/@angular/cdk@22.3.0/listbox?external=@angular/core,@angular/common",
    "@angular/platform-browser":
      "https://esm.sh/@angular/platform-browser@22.3.0",
    "@kadaster/ggc-models":
      "https://esm.sh/@kadaster/ggc-models@5.2.0?external=@angular/core,@angular/common",
    "@kadaster/ggc-map":
      "https://esm.sh/@kadaster/ggc-map@5.5.0?external=@angular/core,@angular/common,@angular/common/http,@kadaster/ggc-models,ol",
    "@kadaster/ggc-legend":
      "https://esm.sh/@kadaster/ggc-legend@5.0.1?external=@angular/core,@angular/common,@kadaster/ggc-map,@kadaster/ggc-map-3d,@kadaster/ggc-models",
    "@kadaster/ggc-search-location":
      "https://esm.sh/@kadaster/ggc-search-location@5.0.2?external=@angular/core,@angular/common,@angular/cdk,@kadaster/ggc-map,@kadaster/ggc-map-3d,@kadaster/ggc-models,ol,proj4",
    "@kadaster/ggc-dataset-tree":
      "https://esm.sh/@kadaster/ggc-dataset-tree@5.1.0?external=@angular/core,@angular/common,@kadaster/ggc-map,@kadaster/ggc-map-3d,@kadaster/ggc-models,bootstrap,popper.js",
    "@kadaster/ggc-toolbar":
      "https://esm.sh/@kadaster/ggc-toolbar@5.0.0?external=@angular/core,@angular/common,@kadaster/ggc-map,@kadaster/ggc-models",
    "@kadaster/ggc-map-3d":
      "https://esm.sh/@kadaster/ggc-map-3d@5.0.1?external=@angular/core,@angular/common,@kadaster/ggc-models,@cesium/engine,@cesium/widgets,jsonschema,url",
    "@cesium/engine":
      "https://esm.sh/@cesium/engine@21.0.1?external=@cesium/widgets",
    "@cesium/widgets":
      "https://esm.sh/@cesium/widgets@13.2.1?external=@cesium/engine",
    jsonschema: "https://esm.sh/jsonschema@1.5.0",
    url: "https://esm.sh/url@0.11.4",
    bootstrap: "https://esm.sh/bootstrap@4.6.2?external=jquery,popper.js",
    "popper.js": "https://esm.sh/popper.js@1.16.1",
    jquery: "https://esm.sh/jquery@3.8.0",
    proj4: "https://esm.sh/proj4@2.20.9",
    rbush: "https://esm.sh/rbush@4",
    earcut: "https://esm.sh/earcut@3",
    geotiff: "https://esm.sh/geotiff@3",
    pbf: "https://esm.sh/pbf@4.0.1",
    zarrita: "https://esm.sh/zarrita@0.7",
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
    )
  };
  private playgroundUpdateId = 0;
  private readonly cesiumPlaygroundSetup =
    "Object.assign(globalThis, { CESIUM_BASE_URL: 'https://cdnjs.cloudflare.com/ajax/libs/cesium/1.134.1/' });";

  private readonly sessionStorageService = inject(SessionStorageService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly drawService = inject(GgcDrawService);

  async ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      this.currentStep = +params["step"] || 1;
      void this.loadQuickstartExercise(this.currentStep);
    });

    const initialExercise = this.getQuickstartExercise(2);
    if (!initialExercise) {
      throw new Error("De kaart-oefening voor de live editor ontbreekt.");
    }

    this.playground = await createPlayground("#container", {
      template: "angular",
      config: {
        markup: { language: "html", content: initialExercise.markup },
        style: { language: "scss", content: initialExercise.style },
        script: {
          language: "typescript",
          content: initialExercise.todoCode
        },
        imports: this.playgroundImports
      }
    });
    await this.loadQuickstartExercise(this.currentStep);
  }

  private async loadQuickstartExercise(step: number) {
    const exercise = this.getQuickstartExercise(step);
    const playground = this.playground;
    if (!exercise || !playground) {
      return;
    }

    const updateId = ++this.playgroundUpdateId;
    this.playgroundMessage = "De oefening wordt geladen...";
    try {
      await playground.show("script");
      if (updateId !== this.playgroundUpdateId) {
        return;
      }

      await playground.setConfig({
        activeEditor: "script",
        markup: { language: "html", content: exercise.markup },
        style: { language: "scss", content: exercise.style },
        script: {
          language: "typescript",
          content: exercise.todoCode,
          hiddenContent: step === 8 ? this.cesiumPlaygroundSetup : ""
        }
      });
      if (updateId !== this.playgroundUpdateId) {
        return;
      }

      await playground.run();
      if (updateId === this.playgroundUpdateId) {
        this.playgroundMessage = "";
      }
    } catch (error) {
      console.error("De live code-oefening kon niet worden geladen.", error);
      if (updateId === this.playgroundUpdateId) {
        this.playgroundMessage =
          "De live code-oefening kon niet worden geladen. Probeer het opnieuw.";
      }
    }
  }

  async vulVoorbeeldoplossingIn() {
    const playground = this.playground;
    const exercise = this.getQuickstartExercise(this.currentStep);
    if (!playground || !exercise) {
      this.playgroundMessage =
        "De live editor is nog niet klaar. Probeer het zo opnieuw.";
      return;
    }

    const updateId = ++this.playgroundUpdateId;
    this.playgroundMessage = "Bezig met het laden van de voorbeeldoplossing...";
    try {
      await playground.show("script");
      if (updateId !== this.playgroundUpdateId) {
        return;
      }

      await playground.setConfig({
        activeEditor: "script",
        markup: { language: "html", content: exercise.markup },
        style: { language: "scss", content: this.getQuickstartSolutionStyle() },
        script: {
          language: "typescript",
          content: exercise.solution,
          hiddenContent:
            this.currentStep === 8 ? this.cesiumPlaygroundSetup : ""
        }
      });
      if (updateId !== this.playgroundUpdateId) {
        return;
      }

      await playground.run();
      if (updateId === this.playgroundUpdateId) {
        this.playgroundMessage =
          "De voorbeeldoplossing is ingevuld en uitgevoerd.";
      }
    } catch (error) {
      console.error("De voorbeeldoplossing kon niet worden geladen.", error);
      if (updateId === this.playgroundUpdateId) {
        this.playgroundMessage =
          "De voorbeeldoplossing kon niet worden geladen. Probeer het opnieuw.";
      }
    }
  }

  private getQuickstartSolutionStyle(): string {
    if (this.currentStep === 6) {
      return `${this.componentStyles}\n\n${this.datasetSwitcherScss}`;
    }
    return this.getQuickstartExercise(this.currentStep)?.style ?? "";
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
