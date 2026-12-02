import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { GgcDrawService } from "@kadaster/ggc-map";
import { of, Subject } from "rxjs";
import { vi } from "vitest";
import { SessionStorageService } from "../service/session-storage.service";
import { QuickstartComponent } from "./quickstart.component";

const createPlayground = vi.hoisted(() => vi.fn());
vi.mock("livecodes", () => ({ createPlayground }));

describe("QuickstartComponent", () => {
  it("should use the playground map module for the toolbar's lazy import", async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { queryParams: of({ step: 7 }) } },
        { provide: Router, useValue: {} },
        { provide: GgcDrawService, useValue: {} },
        { provide: SessionStorageService, useValue: {} }
      ]
    });
    createPlayground.mockResolvedValue({
      show: vi.fn().mockResolvedValue(undefined),
      setConfig: vi.fn().mockResolvedValue(undefined),
      run: vi.fn().mockResolvedValue(undefined)
    });
    const component = TestBed.runInInjectionContext(
      () => new QuickstartComponent()
    );

    await component.ngOnInit();

    const imports = createPlayground.mock.calls[0][1].config.imports;
    const toolbarUrl = new URL(imports["@kadaster/ggc-toolbar"]);
    expect(toolbarUrl.searchParams.get("external")?.split(",")).toContain(
      "@kadaster/ggc-map"
    );
    expect(imports["@kadaster/ggc-map"]).toContain("@kadaster/ggc-map@5.5.0");
  });

  it("should configure Cesium outside the visible 3D exercise and clear it for other steps", async () => {
    const queryParams = new Subject<{ step: number }>();
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { queryParams } },
        { provide: Router, useValue: {} },
        { provide: GgcDrawService, useValue: {} },
        { provide: SessionStorageService, useValue: {} }
      ]
    });
    const playground = {
      show: vi.fn().mockResolvedValue(undefined),
      setConfig: vi.fn().mockResolvedValue(undefined),
      run: vi.fn().mockResolvedValue(undefined)
    };
    createPlayground.mockResolvedValue(playground);
    const component = TestBed.runInInjectionContext(
      () => new QuickstartComponent()
    );
    await component.ngOnInit();

    queryParams.next({ step: 8 });
    await vi.waitFor(() =>
      expect(playground.setConfig).toHaveBeenLastCalledWith(
        expect.objectContaining({
          script: expect.objectContaining({
            content: expect.not.stringContaining("CESIUM_BASE_URL"),
            hiddenContent: expect.stringContaining(
              "https://cdnjs.cloudflare.com/ajax/libs/cesium/1.134.1/"
            )
          })
        })
      )
    );
    await component.vulVoorbeeldoplossingIn();
    expect(playground.setConfig).toHaveBeenLastCalledWith(
      expect.objectContaining({
        script: expect.objectContaining({
          content: expect.not.stringContaining("CESIUM_BASE_URL"),
          hiddenContent: expect.stringContaining("CESIUM_BASE_URL")
        })
      })
    );

    queryParams.next({ step: 2 });
    await vi.waitFor(() =>
      expect(playground.setConfig).toHaveBeenLastCalledWith(
        expect.objectContaining({
          script: expect.objectContaining({ hiddenContent: "" })
        })
      )
    );
  });

  it("should insert the corresponding inline template in every live solution", async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: GgcDrawService, useValue: {} },
        { provide: SessionStorageService, useValue: {} }
      ]
    });

    const component = TestBed.runInInjectionContext(
      () => new QuickstartComponent()
    );
    const playground = {
      show: vi.fn().mockResolvedValue(undefined),
      setConfig: vi.fn().mockResolvedValue(undefined),
      run: vi.fn().mockResolvedValue(undefined)
    };
    Object.defineProperty(component, "playground", { value: playground });

    const examples = [
      { step: 3, html: component.legendHtml },
      { step: 4, html: component.searchLocationHtml },
      { step: 5, html: component.datasetTreeHtml },
      { step: 6, html: component.datasetSwitcherHtml },
      { step: 7, html: component.toolbarHtml },
      { step: 8, html: component.map3DHtml }
    ];

    for (const example of examples) {
      component.currentStep = example.step;
      await component.vulVoorbeeldoplossingIn();

      expect(playground.setConfig).toHaveBeenLastCalledWith(
        expect.objectContaining({
          script: expect.objectContaining({
            language: "typescript",
            content: expect.stringContaining(
              `template: \`\n${example.html}\n\``
            )
          })
        })
      );
      const script = playground.setConfig.mock.lastCall?.[0].script.content;
      expect(script).not.toContain("templateUrl:");
      expect(script).not.toContain("styleUrl:");
      if (example.step === 3) {
        expect(script).toContain('"layerId": "brtAchtergrondkaartStandaard"');
      }
      expect(script).not.toContain("CESIUM_BASE_URL");
    }
    expect(playground.run).toHaveBeenCalledTimes(examples.length);
  });
});
