import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  signal,
  viewChild
} from "@angular/core";
import { createPlayground, type Config, type Playground } from "livecodes";

@Component({
  selector: "ggc-home-livecodes",
  template: `
    @if (failed()) {
      <p role="alert">LiveCodes kon niet worden geladen.</p>
    }
    <div #container></div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LivecodesComponent {
  readonly exampleHtml = input.required<string>();
  readonly kaartconfig = input.required<string>();
  readonly createConfig =
    input.required<
      (exampleHtml: string, kaartconfig: string) => Partial<Config>
    >();

  protected readonly failed = signal(false);
  private readonly container =
    viewChild.required<ElementRef<HTMLElement>>("container");

  constructor() {
    afterRenderEffect((onCleanup) => {
      const config = this.createConfig()(
        this.exampleHtml(),
        this.kaartconfig()
      );
      let disposed = false;
      let playground: Playground | undefined;
      this.failed.set(false);

      createPlayground(this.container().nativeElement, {
        config,
        loading: "eager"
      })
        .then((createdPlayground) => {
          if (disposed) {
            void createdPlayground.destroy();
          } else {
            playground = createdPlayground;
          }
        })
        .catch((error: unknown) => {
          console.error("LiveCodes kon niet worden geladen", error);
          if (!disposed) {
            this.failed.set(true);
          }
        });

      onCleanup(() => {
        disposed = true;
        if (playground) {
          void playground.destroy();
        }
      });
    });
  }
}
