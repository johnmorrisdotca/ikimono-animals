import "@angular/compiler";
import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { AnimalViewComponent } from "./animal-view.component";

void bootstrapApplication(AnimalViewComponent, { providers: [provideZonelessChangeDetection()] });
