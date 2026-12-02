import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { GgcDrawService } from "@kadaster/ggc-map";
import { vi } from "vitest";
import { SessionStorageService } from "../service/session-storage.service";
import { QuickstartComponent } from "./quickstart.component";

describe("QuickstartComponent", () => {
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
          script: {
            language: "typescript",
            content: expect.stringContaining(
              `template: \`\n${example.html}\n\``
            )
          }
        })
      );
      const script = playground.setConfig.mock.lastCall?.[0].script.content;
      expect(script).not.toContain("templateUrl:");
      expect(script).not.toContain("styleUrl:");
      if (example.step === 3) {
        expect(script).toContain('"layerId": "brtAchtergrondkaartStandaard"');
      }
    }
    expect(playground.run).toHaveBeenCalledTimes(examples.length);
  });
});
