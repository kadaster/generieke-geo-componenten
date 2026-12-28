import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "ggc-home-example-basic-adv-switch",
  imports: [RouterLink],
  styleUrl: "./example-basic-adv-switch.component.scss",
  templateUrl: "./example-basic-adv-switch.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExampleBasicAdvSwitchComponent {
  readonly route = input.required<string>();
  readonly advanced = input.required<boolean>();
}
