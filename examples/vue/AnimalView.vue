<script setup lang="ts">
import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";

withDefaults(defineProps<{ animal?: string }>(), { animal: "greatwhite" });

// a copy of the package's dist/assets
setAssetBase("/animals/");
</script>

<template>
  <ikimono-animal :animal="animal" style="width: 480px; height: 320px"></ikimono-animal>
</template>
