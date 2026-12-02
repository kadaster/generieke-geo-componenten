import { create3dBasicLivecodesConfig } from "./example-3d-basic.livecodes";

describe("create3dBasicLivecodesConfig", () => {
  it("uses matching pinned Cesium and GGC packages", () => {
    const config = create3dBasicLivecodesConfig("", "[]");

    expect(config.imports).toEqual({
      "@kadaster/ggc-map-3d":
        "https://esm.sh/@kadaster/ggc-map-3d@5.0.1?deps=@cesium/engine@21.0.1,@cesium/widgets@13.2.1,@kadaster/ggc-models@5.2.0",
      "@cesium/engine": "https://esm.sh/@cesium/engine@21.0.1",
      "@cesium/widgets":
        "https://esm.sh/@cesium/widgets@13.2.1?deps=@cesium/engine@21.0.1",
      "@kadaster/ggc-models": "https://esm.sh/@kadaster/ggc-models@5.2.0",
      jsonschema: "https://esm.sh/jsonschema@1.5.0",
      url: "https://esm.sh/url@0.11.4"
    });
    expect(config.stylesheets).toContain(
      "https://cdn.jsdelivr.net/npm/cesium@1.134.0/Build/Cesium/Widgets/widgets.css"
    );
    expect(config.script?.hiddenContent).toContain(
      'buildModuleUrl.setBaseUrl("https://cdn.jsdelivr.net/npm/cesium@1.134.0/Build/Cesium/")'
    );
    expect(config.script?.content).not.toContain("buildModuleUrl");
  });

  it("should start Angular after the visible editor code without showing the startup code", () => {
    const config = create3dBasicLivecodesConfig("", "[]");

    expect(config.script?.content).not.toMatch(
      /bootstrapApplication|provideHttpClient|@angular\/compiler/
    );
    expect(config.script?.hiddenContent).toContain(
      "{{__livecodes_editor_content__}}\n\n" +
        "bootstrapApplication(App, { providers: [provideHttpClient()] })"
    );
  });

  it("includes the example template and its map configuration", () => {
    const config = create3dBasicLivecodesConfig(
      `<ggc-map-3d-viewer
        [webServices]="
          webServicesResource.hasValue()
            ? webServicesResource.value()
            : undefined
        "
      />`,
      '[{"type":"3Dtiles"}]'
    );

    expect(config.script?.content).toContain('[webServices]="mapConfig"');
    expect(config.script?.content).not.toContain("webServicesResource");
    expect(config.script?.content).toContain(
      'mapConfig: Webservice[] = [{"type":"3Dtiles"}]'
    );
  });

  it("escapes template literal characters from the example HTML", () => {
    const config = create3dBasicLivecodesConfig("<p>` ${value} \\</p>", "[]");

    expect(config.script?.content).toContain("<p>\\` \\${value} \\\\</p>");
  });
});
