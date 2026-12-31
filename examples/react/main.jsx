import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";
import { IkimonoAnimal } from "@johnmorrisdotca/ikimono-animals/react";
import { createRoot } from "react-dom/client";

// a copy of the package's dist/assets
setAssetBase("/animals/");

const App = () => <IkimonoAnimal animal="greatwhite" style={{ width: 480, height: 320 }} />;

createRoot(document.getElementById("app")).render(<App />);
