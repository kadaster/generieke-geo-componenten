import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { ExampleBasicAdvSwitchComponent } from "./example-basic-adv-switch.component";

@Component({
  imports: [ExampleBasicAdvSwitchComponent],
  template: `<ggc-home-example-basic-adv-switch
    route="/advanced"
    [advanced]="false"
  />`
})
class BasicExampleComponent {}

@Component({
  imports: [ExampleBasicAdvSwitchComponent],
  template: `<ggc-home-example-basic-adv-switch
    route="/basic"
    [advanced]="true"
  />`
})
class AdvancedExampleComponent {}

describe("ExampleBasicAdvSwitchComponent", () => {
  it("should show the current state and navigate between both examples", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: "basic", component: BasicExampleComponent },
          { path: "advanced", component: AdvancedExampleComponent }
        ])
      ]
    });

    const harness = await RouterTestingHarness.create("/basic");
    const router = TestBed.inject(Router);

    const basicButton = harness.routeNativeElement?.querySelector("button");
    expect(basicButton?.textContent).toContain("Extra opties");
    expect(basicButton?.getAttribute("aria-pressed")).toBe("false");
    expect(basicButton?.querySelector(".indicator.checked")).toBeNull();
    basicButton?.click();
    await harness.fixture.whenStable();

    expect(router.url).toBe("/advanced");
    const advancedButton = harness.routeNativeElement?.querySelector("button");
    expect(advancedButton?.getAttribute("aria-pressed")).toBe("true");
    expect(advancedButton?.querySelector(".indicator.checked")).not.toBeNull();
    advancedButton?.click();
    await harness.fixture.whenStable();

    expect(router.url).toBe("/basic");
  });
});
