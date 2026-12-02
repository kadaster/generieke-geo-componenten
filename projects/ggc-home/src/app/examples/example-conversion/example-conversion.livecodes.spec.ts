import { createConversionLivecodesConfig } from "./example-conversion.livecodes";

describe("createConversionLivecodesConfig", () => {
  it("should link to the host's sample files from the LiveCodes frame", () => {
    const config = createConversionLivecodesConfig(
      `<a href="/assets/conversion/Gemeentes Groningen.zip" download>Shapefile</a>
<a href="#details">Details</a>`,
      "https://example.test/conversion"
    );

    expect(config.script?.content).toContain(
      'href="https://example.test/assets/conversion/Gemeentes%20Groningen.zip" target="_blank" rel="noopener noreferrer" download'
    );
    expect(config.script?.content).toContain('href="#details"');
  });
});
