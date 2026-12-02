import { createDatasetTreeTemplatesLivecodesConfig } from "./example-dataset-tree-templates.livecodes";

describe("createDatasetTreeTemplatesLivecodesConfig", () => {
  it("uses pinned packages and shares the map package with the dataset tree", () => {
    const config = createDatasetTreeTemplatesLivecodesConfig("", "[]", "[]");

    expect(config.imports).toEqual({
      "@kadaster/ggc-map":
        "https://esm.sh/@kadaster/ggc-map@5.5.0?deps=ol@10.9.0",
      "@kadaster/ggc-dataset-tree":
        "https://esm.sh/@kadaster/ggc-dataset-tree@5.1.0?deps=@kadaster/ggc-map@5.5.0,ol@10.9.0",
      "@kadaster/ggc-models": "https://esm.sh/@kadaster/ggc-models@5.2.0"
    });
  });

  it("provides the embedded source and both configurations to the Angular app", () => {
    const config = createDatasetTreeTemplatesLivecodesConfig(
      '<ggc-dataset-tree [themes]="datasetTreeConfig" />',
      '[{"type":"wms"}]',
      '[{"themeName":"Voorbeeld","datasets":[]}]'
    );

    expect(config.script?.content).toContain(
      '<ggc-dataset-tree [themes]="datasetTreeConfig" />'
    );
    expect(config.script?.content).toContain(
      'mapConfig: Webservice[] = [{"type":"wms"}]'
    );
    expect(config.script?.content).toContain(
      'datasetTreeConfig: Theme[] = [{"themeName":"Voorbeeld","datasets":[]}]'
    );
  });

  it("loads the icon stylesheet required by dataset tree checkboxes", () => {
    const config = createDatasetTreeTemplatesLivecodesConfig("", "[]", "[]");

    expect(config.stylesheets).toContain(
      "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css"
    );
  });

  it("escapes template literal characters from the example HTML", () => {
    const config = createDatasetTreeTemplatesLivecodesConfig(
      "<p>` ${value} \\</p>",
      "[]",
      "[]"
    );

    expect(config.script?.content).toContain("<p>\\` \\${value} \\\\</p>");
  });
});
