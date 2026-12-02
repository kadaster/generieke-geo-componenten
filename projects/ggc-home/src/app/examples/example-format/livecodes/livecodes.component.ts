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

export type LivecodesConfigFactory = (exampleHtml: string) => Partial<Config>;

@Component({
  selector: "ggc-home-livecodes",
  template: `
    @if (failed()) {
      <p role="alert">LiveCodes kon niet worden geladen.</p>
    }
    <div #container class="playground" data-default-styles="false"></div>
  `,
  styles: `
    .playground {
      box-sizing: border-box;
      height: calc(100dvh - 6rem);
      min-height: 40rem;
      overflow: hidden;
      resize: vertical;
      border: 1px solid black;
      border-radius: 8px;
      background: white;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LivecodesComponent {
  readonly exampleHtml = input.required<string>();
  readonly createConfig = input.required<LivecodesConfigFactory>();

  protected readonly failed = signal(false);
  private readonly container =
    viewChild.required<ElementRef<HTMLElement>>("container");

  constructor() {
    afterRenderEffect((onCleanup) => {
      const config = this.createConfig()(this.exampleHtml());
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
