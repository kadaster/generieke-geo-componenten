import { HttpClient } from "@angular/common/http";
import { inject, Service } from "@angular/core";
import { map, Observable } from "rxjs";
import { Webservice2DType } from "@kadaster/ggc-models";
import { Webservice } from "@kadaster/ggc-map";

export interface QwenMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface QwenResponseRaw {
  answer: string | null;
}

interface LayerContext {
  layerId: string;
  title?: string;
  urlCapabilities: string;
}

export interface QwenResponse {
  layerIds: string[] | null;
  text?: string | null;
  location?: string | null;
}

function isQwenResponse(value: unknown): value is QwenResponse {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  return (
    !("text" in value) || value.text === null || typeof value.text === "string"
  );
}

@Service()
export class QwenService {
  private readonly httpClient = inject(HttpClient);
  private readonly endpoint = "http://127.0.0.1:8000/ask";
  private readonly system =
    'Zoek de juiste layerIds voor de vraag van de gebruiker. Gebruik de meegegeven url als bron waar je de bijbehorende data vandaan kan halen. Antwoord uitsluitend met geldige JSON in dit formaat: {"layerIds": string[], "text": string, "location": string}. Zet in layerIds de layerIds die het beste passen, maar stuur maximaal 5 layerIds terug. Graag in volgorde van zichtbaarheid, waarbij de eerste layerId in de lijst de laag is die onderop hoort te liggen. Dus achtergrondlagen graag als eerst in de lijst, daarna grote vlakken en aan het eind van de lijst lijnen of open figuren. Anders is het null. Zet het tekstuele antwoord in text. Ik wil layerId niet genoemd hebben in het antwoord, dit is een technische term waar de gebruiker niet veel aan heeft. Gebruik in plaats daarvan de meegegeven title. Binnen locatie wil ik een zoekterm voor bijvoorbeeld gemeente, adres, postcode, perceel of plaats als deze relevant is voor de opgegeven zoekterm. Adressen, steden en provincies mogen gecombineerd worden in een location met spaties. Graag voorrang geven op specifiekere locaties, zoals een adres eerder kiezen dan een woonplaats. Mocht deze er niet zijn, dan null returnen.';

  private context: LayerContext[] = [];

  chat(message: string): Observable<QwenResponse> {
    return this.httpClient
      .post<QwenResponseRaw | null>(this.endpoint, {
        question: message,
        system: this.system + "\n\n" + this.layerContextsToString(this.context)
      })
      .pipe(
        map((response) => {
          const content = response?.answer;
          if (typeof content !== "string" || !content.trim()) {
            throw new Error("Qwen returned no assistant response text.");
          }

          const parsedResponse: unknown = JSON.parse(content);
          if (!isQwenResponse(parsedResponse)) {
            throw new Error("Qwen returned an invalid response format.");
          }
          return parsedResponse;
        })
      );
  }

  layerContextsToString(layerContexts: LayerContext[]): string {
    return layerContexts
      .map(
        (context) =>
          `- layerId: ${context.layerId}, Capabilities URL: ${context.urlCapabilities}`
      )
      .join(";\n ");
  }

  buildLayerContext(config: Webservice[]) {
    this.context = [];
    for (const service of config) {
      if (service.layers) {
        for (const layer of service.layers) {
          const urlCapabilities = this.createCapabilitiesUrl(
            service.url,
            service.type as Webservice2DType
          );
          this.context.push({
            layerId: layer.layerId!,
            title: layer.title,
            urlCapabilities
          });
        }
      }
    }
    console.log(this.context);
  }

  createCapabilitiesUrl(url: string, type: Webservice2DType): string {
    if (url.includes("ogc")) {
      const baseUrl = url.split("/tiles/")[0];
      return baseUrl + "?f=json";
    }

    const newUrl = url.split("?")[0];

    switch (type) {
      case Webservice2DType.GEOJSON:
        return newUrl + "?request=GetCapabilities&service=WFS";
      case Webservice2DType.WMS:
        return newUrl + "?request=GetCapabilities&service=WMS";
      case Webservice2DType.WMTS:
        return newUrl + "?request=GetCapabilities&service=WMTS";
      default:
        throw new Error(`Unsupported web service type: ${type}`);
    }
  }
}
