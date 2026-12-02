## Lokaal opstarten ontwikkelomgeving

Run het script 'npm run build:all' zodat er een build beschikbaar is voor alle componenten in de dist folder. Start
vervolgens de applicatie met 'ng serve -o'.

In angular.json is de optie "vendorSourceMap" toegevoegd, zodat bij het starten van de applicatie ook de sourceMap van
de ggc worden toegevoegd en deze code te debuggen is.

### Qwen lokaal gebruiken

Voor het Qwen-voorbeeld is een lokale ontwikkelproxy nodig. Stel in PowerShell een
gatewaytoken in en start GGC Home met de proxy:

```powershell
$env:QWEN_API_TOKEN = "<gatewaytoken>"
npm start -- --project ggc-home --proxy-config proxy.qwen.cjs
```

De proxy voegt de token server-side toe en is alleen beschikbaar tijdens lokaal
ontwikkelen. Voor een productieomgeving is een eigen backend of reverse proxy nodig.
Start de ontwikkelserver opnieuw wanneer de token of proxyconfiguratie verandert.

## Lokaal aanpassingen van componenten testen

Als je lokaal een aanpassing maakt aan een (of meerdere) component(en) en deze gemakkelijk wilt testen binnen een andere
applicatie dan kan dat zonder dat hier eerst een snapshot voor hoeft te worden aangemaakt.

Om dit te doen maak je eerst lokaal een build van het desbetreffende component met:
`npm run build:<component-naam>`. Het component zal nu te vinden zijn binnen de `dist`-folder. Navigeer vanuit de
console naar het component in de `dist`-folder en voer binnen de folder van het component het volgende command
uit: `npm pack`.

In de afnemende applicatie voeg je deze toe
door: `npm install <path-vanuit-applicatie-naar-ggs-ggc-library>/ggs-ggc-library/dist/<component-naam>/<package-naam>.tgz`. De lokaal
gemaakte build wordt hiermee toegevoegd aan de `package.json` van de afnemende applicatie en kan nu gebruikt worden.

💡 Soms werkt het lokaal builden en installeren niet direct. Een van de volgende oplossingen kan hierbij helpen:

- Voeg in `angular.json` de volgende property toe: `projects.<project-name>.architect.build.options.preserveSymlinks: true`
- De cache kan in de weg zitten wanneer er meerdere keren een package wordt gebouwd met hetzelfde versienummer. Dit kan je voorkomen door in `projects/<package-naam>/package.json` het versienummer in te vullen.

## Lokale snapshot packages

Je kunt lokale snapshot builds maken en automatisch laten installeren in Angular-projecten binnen de workspace (bijvoorbeeld `~/workspace`):

```bash
npm run snapshot
```

Het script:

- toont interactief welke GGC libraries gebouwd kunnen worden
- selecteert standaard de libraries waarin git-wijzigingen gevonden zijn
- zet tijdelijk een unieke snapshot-versie op de packages in de vorm `<bestaande-versie>-snapshot.YYYYMMDDHHmmssSSS`
- zoekt in `~/workspace` naar Angular-projecten die deze `@kadaster/ggc-*` packages al als dependency hebben
- laat je kiezen in welke doelprojecten de snapshot geïnstalleerd wordt
- kopieert de gegenereerde `.tgz` bestanden eerst naar `<doelproject>/.snapshots/ggc/`
- voert daarna `npm install .snapshots/ggc/<bestand>.tgz` uit

In de interactieve modus gebruik je:

- `↑` / `↓` om door de lijst te bewegen
- `spatie` om een item aan of uit te zetten
- `a` om alles te selecteren
- `n` om alles uit te zetten
- `Enter` om te bevestigen

Alleen specifieke packages snapshotten kan ook:

```bash
npm run snapshot -- --packages ggc-models,ggc-map
```

Alleen specifieke doelprojecten in je workspace bijwerken:

```bash
npm run snapshot -- --targets ggs-pmk-kaarten-van-nl,ggs-pmk-beheer-app
```

Zonder interactieve prompts, met alleen de gewijzigde packages als default-selectie:

```bash
npm run snapshot -- --no-interactive
```

## Linter

De Generieke Geo componenten maken gebruik van ESLint / Prettier. Je kunt je editor instellen dat 'On Save' de linter
draait en automatisch fixes doet.

### WebStorm/IntelliJ

Ga naar Settings en zoek op prettier (Languages & Frameworks > Javascript > Prettier)

- Kies [x] Automatic Prettier configuration
- Kies [x] Run on save
- Klik op [ OK ]

## Releaseproces van componenten

1. Zorg ervoor dat alle wijzigingen zijn gemerged
2. Start de ["Create releases" workflow](https://github.com/kadaster/generieke-geo-componenten/actions/workflows/publish.yml) op de `main` branch
3. Kies voor patch, minor of major
4. Kies de componenten die je wilt releasen en start de workflow

Wil je bijvoorbeeld voor 2 componenten een patch release en voor 2 andere componenten een minor release maken, start dan de workflow 2x.

## Dependency-updates

[Renovate](https://github.com/apps/renovate) gebruikt de configuratie in [renovate.json](renovate.json) om updates voor de npm-workspace en GitHub Actions voor te stellen. Waar nodig wordt ook `package-lock.json` bijgewerkt. Bekende monorepo-dependencies worden gegroepeerd en het Dependency Dashboard geeft een overzicht van de updates. Het Dockerfile wordt wel gedetecteerd, maar de image wordt niet bijgewerkt omdat de registry een variabele is.

Pull requests worden na review en geslaagde CI handmatig gemerged. Interne GGC-dependencies blijven onderdeel van het bestaande releaseproces.

## TS docs.

Om de TS docs HTML te genereren kun je het script `npm run tsdocs:generate` runnen.
Deze genereerd de HTML bestanden in ../docs-builder/tsdocs, hier kun je de index.html terugvinden en openen in je browser.

Als je de docs van je nieuwe component of service niet terugziet: Kijk dan of de `public-api.ts` in de `"entryPoints":[]` van `typedoc.json` staat.

(Bij het generen van de documentatie wordt de tsdocs folder meegenomen in build van de GGC documentatie: zie `build-docs.sh`)

## npm error na npm install met snapshot in ggc-map-3d

In sommige gevallen geeft npm install de volgende error.
`npm ERR! Cannot set properties of null (setting 'parent')`
`npm ERR! A complete log of this run can be found in: ...`
De genoemde log geeft echter geen verdere (nuttige) info om de fout te vinden.
Zoeken op google geeft de indicatie dat er ergens een peer-dependency niet opgelost kan worden.

Specifiec voor de ggc-library krijg je dit als je een snapshot gebruikt voor ggc-map-3d.
Deze komt in confilct met de peerDependency op ggc-map-3d in ggc-shared.
Het snapshot nummer wordt niet als hoger dan de gevraagde dependency herkend.

Praktisch kan dit opgelost met `npm install --legacy-peer-deps`

## Genereren README bestanden

De generieke `README.md` wordt samengevoegd met een optioneel `README.project.md` bestand in de map `projects/ggc-xxx/src`. Draai het volgende commando om de README bestanden te genereren:

`npm run generate-readme-files`

De README bestanden worden nu gegenereerd met de juiste titel, licentie en optioneel de project-specifieke README. Controleer voor het committen of de juiste wijzigingen zijn doorgevoerd en of de replaces die gedaan worden nog juist zijn.
