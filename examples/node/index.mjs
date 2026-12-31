import { ANIMALS, animal, search } from "@johnmorrisdotca/ikimono-animals";

const shark = animal("greatwhite");
console.log(`${ANIMALS.length} animals`);
console.log(shark.name.en, shark.name.ja, `${shark.facts.longest.value} cm`);
console.log(search("ペンギン").map((one) => one.name.en));
