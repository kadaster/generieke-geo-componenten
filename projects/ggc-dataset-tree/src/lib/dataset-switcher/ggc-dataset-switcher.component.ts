import {
  Component,
  inject,
  input,
  OnChanges,
  output,
  signal,
  SimpleChanges
} from "@angular/core";
import { Theme } from "../model/theme/theme.model";
import { DatasetSwitcherButton } from "./model/dataset-switcher-button.model";
import { DatasetSwitcherEvent } from "./model/dataset-switcher-event.model";
import { Dataset } from "../model/theme/dataset.model";
import {
  DatasetTreeLayer,
  DatasetTreeWebservice
} from "../model/theme/dataset-tree-webservice.model";
import { DEFAULT_MAPINDEX, ViewerType } from "@kadaster/ggc-models";
import { DatasetTreeMapConnectService } from "../dataset-tree/service/dataset-tree-map-connect.service";

/**
 * Dataset-switcher component.
 *
 * Dit component rendert een set radio buttons (op basis van {@link DatasetSwitcherButton})
 * waarmee de gebruiker tussen {@link Theme}'s kan wisselen.
 *
 * Wanneer een theme actief wordt:
 * - wordt een {@link DatasetSwitcherEvent} ge-emit (via {@link events});
 * - worden de onderliggende kaartlagen van het theme zichtbaar gemaakt via de OL layer service.
 *
 * ## Initialisatiegedrag
 * Zodra {@link themes} “beschikbaar wordt” (van leeg → gevuld), bepaalt het component automatisch
 * een initiële actieve theme:
 * - als er al lagen zichtbaar zijn op de kaart, wordt het theme gekozen dat daarbij hoort;
 * - anders wordt het theme gekozen dat overeenkomt met de eerste knop in {@link datasetSwitcherButtons}.
 *
 * Let op: deze initiële selectie gebeurt asynchroon (via `setTimeout`) om input-bindingen eerst te laten stabiliseren.
 */
@Component({
  selector: "ggc-dataset-switcher",
  templateUrl: "./ggc-dataset-switcher.component.html",
  styleUrls: ["./ggc-dataset-switcher.component.css"]
})
export class GgcDatasetSwitcherComponent implements OnChanges {
  /**
   * Beschikbare themes waaruit gekozen kan worden.
   *
   * Als deze input overgaat van leeg → gevuld, probeert het component automatisch een initiële actieve theme te bepalen.
   */
  readonly themes = input<Theme[]>([]);

  /**
   * De theme die actief is bij de initialisatie van de dataset switcher. Default wordt het eerste theme actief.
   * Let op: De dataset switcher zet niet automatisch de lagen aan van het initiële thema,
   * dit moet je zelf inregelen via de zichtbaarheid van de losse lagen in de layer configuratie.
   */
  readonly initialActiveTheme = input<string>();

  /**
   * Knoppen die in de UI getoond worden.
   *
   * De `name` van een knop moet overeenkomen met de {@link Theme} om selectie te laten werken.
   */
  readonly datasetSwitcherButtons = input<DatasetSwitcherButton[]>([]);

  /**
   * Identificeert de kaart/viewer waarop laag-zichtbaarheid wordt toegepast.
   */
  readonly mapIndex = input(DEFAULT_MAPINDEX);

  /**
   * Geeft aan of deze dataset switcher werkt met een 2D of 3D viewer
   */
  readonly viewerType = input(ViewerType.TWEE_D);

  /**
   * Event-stream voor consumers van dit component.
   *
   * Emit bij theme-wissels (handmatig of via initiële selectie).
   */
  readonly events = output<DatasetSwitcherEvent>();

  /**
   * Huidig actieve theme. Wordt gebruikt om:
   * - de radio button checked-state te bepalen;
   * - het vorige theme “uit” te zetten bij wissel.
   */
  protected activeTheme = signal<Theme | undefined>(undefined);

  private readonly datasetTreeMapConnectService = inject(
    DatasetTreeMapConnectService
  );

  /**
   * Angular lifecycle hook die wordt aangeroepen bij input changes.
   *
   * Specifiek luistert dit component naar veranderingen in {@link themes}.
   * Als themes “net beschikbaar” zijn geworden (previous leeg/undefined, current gevuld),
   * start het component een asynchrone initiële selectie.
   *
   * @param changes - Angular {@link https://angular.dev/api/core/SimpleChanges SimpleChanges} object met gewijzigde inputs.
   */
  ngOnChanges(changes: SimpleChanges): void {
    const themesChange = changes["themes"];
    if (themesChange) {
      const previous: Theme[] = themesChange.previousValue ?? [];
      const current: Theme[] = themesChange.currentValue ?? [];

      const becameAvailable = previous.length === 0 && current.length > 0;
      if (!becameAvailable) return;

      void this.setInitialActiveTheme();
      return;
    }

    const initialActiveThemeChange = changes["initialActiveTheme"];
    if (initialActiveThemeChange) {
      void this.setInitialActiveTheme();
    }
  }

  /**
   * Handler voor `(change)` events vanaf de radio buttons.
   *
   * Haalt de theme-naam uit `event.target.id`, zoekt het bijbehorende {@link Theme}
   * en voert vervolgens twee acties uit:
   * 1) emit een {@link DatasetSwitcherEvent};
   * 2) pas kaartlaag-zichtbaarheid aan via `processMap`.
   *
   * @param changeEvent - DOM event afkomstig van de radio input.
   */
  handleChangeEvent(changeEvent: Event): void {
    const target = changeEvent.target as HTMLInputElement | null;
    const themeName = target?.id;
    if (!themeName) return;

    const theme = this.getThemeFromName(themeName);
    if (!theme) return;

    this.sendChangeEvent(theme);
    void this.processMap(theme);
  }

  /**
   * Emit het switch-event voor consumers van dit component.
   *
   * @param theme - Het theme dat actief is geworden.
   */
  private sendChangeEvent(theme: Theme): void {
    this.events.emit(
      new DatasetSwitcherEvent(
        `${theme.themeName} geactiveerd in ggc-dataset-switcher`,
        theme
      )
    );
  }

  /**
   * Past de zichtbaarheid van lagen op de kaart aan op basis van de gekozen theme.
   *
   * Dit doet:
   * - laadt de OL layer service (lazy);
   * - zet de lagen van de vorige {@link activeTheme} uit (indien aanwezig);
   * - zet de lagen van de nieuwe theme aan;
   * - update {@link activeTheme}.
   *
   * @param theme - The theme dat geactiveerd moet worden.
   */
  private async processMap(theme: Theme) {
    if (this.activeTheme()) {
      await this.setVisibilityTheme(this.activeTheme() as Theme, false);
    }

    await this.setVisibilityTheme(theme, true);
    this.activeTheme.set(theme);
  }

  /**
   * Zoekt een theme op naam in {@link themes}.
   *
   * @param name - De te zoeken theme-naam (verwacht match met {@link Theme}).
   * @returns Het gevonden {@link Theme}, of `undefined` als er geen match is.
   */
  private getThemeFromName(name: string): Theme | undefined {
    return this.themes().find((theme) => theme.themeName === name);
  }

  /**
   * Zet alle lagen die onder een theme vallen aan of uit.
   *
   * Het component loopt over `theme.datasets -> dataset.services -> service.layers`
   * en roept `setVisibilityLayers` aan met de verzamelde `layerId`s.
   *
   * @param theme - Theme waarvan de lagen aangepast moeten worden.
   * @param visible - Gewenste zichtbaarheid.
   */
  private async setVisibilityTheme(theme: Theme, visible: boolean) {
    theme.datasets.forEach((dataset: Dataset) =>
      dataset.services.forEach(
        async (service: DatasetTreeWebservice) =>
          await this.datasetTreeMapConnectService.setVisibilityLayers(
            (service.layers ?? []).map(
              (layer: DatasetTreeLayer) => layer.layerId
            ),
            visible,
            this.viewerType(),
            this.mapIndex()
          )
      )
    );
  }

  /**
   * Bepaalt en activeert een initiële theme-selectie.
   *
   * Strategie:
   * 1) Als de kaartservice beschikbaar is, zoek een theme met minimaal één zichtbare laag;
   * 2) Zo niet gevonden: probeer de eerste knop uit {@link datasetSwitcherButtons} te matchen naar een theme
   *    en maak die (optioneel) zichtbaar op de kaart.
   *
   * Als er een theme gevonden is:
   * - update {@link activeTheme};
   * - emit een {@link DatasetSwitcherEvent}.
   */
  private async setInitialActiveTheme() {
    const themes = this.themes();

    if (!themes.length) return;

    const activeTheme = this.initialActiveTheme()
      ? (this.getThemeFromName(this.initialActiveTheme()!) ?? themes[0])
      : themes[0];

    this.activeTheme.set(activeTheme);
    this.sendChangeEvent(activeTheme);
  }

  private async findFirstActiveTheme(
    themes: Theme[]
  ): Promise<Theme | undefined> {
    for (const theme of themes) {
      for (const dataset of theme.datasets) {
        for (const service of dataset.services) {
          for (const layer of service.layers ?? []) {
            const visible = await this.datasetTreeMapConnectService.isVisible(
              layer.layerId,
              this.mapIndex(),
              this.viewerType()
            );

            if (visible) {
              return theme;
            }
          }
        }
      }
    }
    return undefined;
  }
}
