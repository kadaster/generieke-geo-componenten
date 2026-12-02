import { createLegendZoomLivecodesConfig } from "./example-legend-zoom.livecodes";

describe("createLegendZoomLivecodesConfig", () => {
  it("uses the same pinned OpenLayers and map package for both GGC components", () => {
    const config = createLegendZoomLivecodesConfig("", "[]");

    expect(config.imports).toEqual({
      "@kadaster/ggc-map":
        "https://esm.sh/@kadaster/ggc-map@5.5.0?deps=ol@10.9.0",
      "@kadaster/ggc-legend":
        "https://esm.sh/@kadaster/ggc-legend@5.0.1?deps=@kadaster/ggc-map@5.5.0,ol@10.9.0"
    });
  });

  it("includes the supplied example and map configuration in the Angular script", () => {
    const config = createLegendZoomLivecodesConfig(
      '<ggc-map [webServices]="mapConfig"></ggc-map>',
      '[{"type":"wms"}]'
    );

    expect(config.script?.content).toContain(
      '<ggc-map [webServices]="mapConfig"></ggc-map>'
    );
    expect(config.script?.content).toContain(
      'mapConfig: Webservice[] = [{"type":"wms"}]'
    );
  });

  it("escapes template literal characters from the example HTML", () => {
    const config = createLegendZoomLivecodesConfig(
      "<p>` ${value} \\</p>",
      "[]"
    );

    expect(config.script?.content).toContain("<p>\\` \\${value} \\\\</p>");
  });
});
