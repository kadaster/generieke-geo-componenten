import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { LivecodesComponent } from "./livecodes.component";

const { createPlayground, destroy } = vi.hoisted(() => ({
  createPlayground: vi.fn(),
  destroy: vi.fn()
}));

vi.mock("livecodes", () => ({ createPlayground }));

describe("LivecodesComponent", () => {
  beforeEach(() => {
    createPlayground.mockReset();
    destroy.mockReset();
    createPlayground.mockResolvedValue({ destroy });
  });

  it("creates a playground from the supplied source and destroys it", async () => {
    const fixture = TestBed.createComponent(LivecodesComponent);
    const createConfig = vi.fn().mockReturnValue({ title: "Voorbeeld" });
    fixture.componentRef.setInput("exampleHtml", "<ggc-legend />");
    fixture.componentRef.setInput("kaartconfig", "[]");
    fixture.componentRef.setInput("createConfig", createConfig);

    await fixture.whenStable();

    expect(createConfig).toHaveBeenCalledWith("<ggc-legend />", "[]");
    expect(createPlayground).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ config: { title: "Voorbeeld" } })
    );

    fixture.destroy();
    expect(destroy).toHaveBeenCalledOnce();
  });

  it("reports a playground creation error", async () => {
    createPlayground.mockRejectedValue(new Error("unavailable"));
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(LivecodesComponent);
    fixture.componentRef.setInput("exampleHtml", "<ggc-legend />");
    fixture.componentRef.setInput("kaartconfig", "[]");
    fixture.componentRef.setInput("createConfig", () => ({}));

    await fixture.whenStable();

    await vi.waitFor(() => {
      expect(fixture.nativeElement.textContent).toContain(
        "LiveCodes kon niet worden geladen."
      );
    });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("destroys a playground that finishes loading after the component", async () => {
    let resolvePlayground: (playground: {
      destroy: typeof destroy;
    }) => void = () => undefined;
    createPlayground.mockReturnValue(
      new Promise((resolve) => {
        resolvePlayground = resolve;
      })
    );
    const fixture = TestBed.createComponent(LivecodesComponent);
    fixture.componentRef.setInput("exampleHtml", "<ggc-legend />");
    fixture.componentRef.setInput("kaartconfig", "[]");
    fixture.componentRef.setInput("createConfig", () => ({}));
    await fixture.whenStable();

    fixture.destroy();
    resolvePlayground({ destroy });
    await vi.waitFor(() => expect(destroy).toHaveBeenCalledOnce());
  });
});
