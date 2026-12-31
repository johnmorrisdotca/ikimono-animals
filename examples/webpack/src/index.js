import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";

// a copy of the package's dist/assets
setAssetBase("/animals/");

document.body.insertAdjacentHTML("beforeend", '<ikimono-animal animal="greatwhite" style="width: 480px; height: 320px"></ikimono-animal>');
