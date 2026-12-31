<script lang="ts">
import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";

let { animal = "greatwhite" }: { animal?: string } = $props();

// a copy of the package's dist/assets
setAssetBase("/animals/");
</script>

<ikimono-animal {animal} style="width: 480px; height: 320px"></ikimono-animal>
