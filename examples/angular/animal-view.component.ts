import { Component, CUSTOM_ELEMENTS_SCHEMA, Input } from "@angular/core";
import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";

// a copy of the package's dist/assets
setAssetBase("/animals/");

@Component({
  selector: "app-animal-view",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<ikimono-animal [attr.animal]="animal" style="width: 480px; height: 320px"></ikimono-animal>`,
})
export class AnimalViewComponent {
  @Input() animal = "greatwhite";
}
