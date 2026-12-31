// The README's pictures and the family's thumbnails, taken from the built demo: pnpm pictures.
import { takePictures } from "./readme-pictures-lib.mjs";

const drawn = async (page) => {
  await page.waitForSelector('#scene[data-view="3d"]', { timeout: 90_000 });
  // the pictures in the cards that are on screen, and the first pose of the animal
  await page.waitForFunction(() =>
    [...document.querySelectorAll("#cards img")]
      .filter((one) => one.checkVisibility() && one.getBoundingClientRect().top < innerHeight - 200)
      .slice(0, 9)
      .every((one) => one.complete),
  );
  await page.waitForTimeout(600);
};
/** Lets them swim for a while, so that several animals are apart, then holds them still. */
const swum = (seconds) => async (page) => {
  await drawn(page);
  await page.click("#play");
  await page.waitForTimeout(seconds * 1000);
  await page.click("#play");
  await page.waitForTimeout(300);
};
const only = process.argv.slice(2);

/** Animals of many kinds beside each other: id, left, top and width, in percent of the card. */
const TOGETHER = [
  ["greatwhite", 0, 2, 37],
  ["manta", 40, 0, 20],
  ["gull", 64, 0, 16],
  ["turtle", 73, 18, 27],
  ["clownfish", 3, 44, 18],
  ["bluetang", 25, 44, 15],
  ["bettared", 1, 72, 17],
  ["emperor_p", 21, 78, 18],
  ["shorecrab", 42, 74, 13],
  ["cat", 58, 66, 15],
];

await takePictures({
  only: only.length ? only : undefined,
  shots: [
    { subject: "hero", views: ["desk", "phone"], url: "/greatwhite/?lang=en", height: 1064, prepare: drawn },
    { subject: "reef", views: ["desk"], url: "/bluetang/?lang=en&count=7", prepare: swum(6), target: "#scene" },
    { subject: "penguins", views: ["desk"], url: "/emperor_p/?lang=en&count=3", prepare: swum(2), target: "#scene" },
    { subject: "octopus", views: ["desk"], url: "/octopus/?lang=en", prepare: swum(3), target: "#scene" },
    { subject: "orca", views: ["desk"], url: "/orca/?lang=en", prepare: swum(3), target: "#scene" },
    { subject: "gulls", views: ["desk"], url: "/gull/?lang=en&count=3", prepare: swum(3), target: "#scene" },
    { subject: "cat", views: ["desk"], url: "/cat/?lang=en", prepare: drawn, target: "#scene" },
    { subject: "embed", views: ["desk"], url: "/use/?lang=en", ready: "#panel .preview", target: "#panel" },
  ],
  thumbnail: {
    url: "/?lang=en&help=off",
    target: "#together",
    label: "Ikimono Animals 生き物",
    prepare: async (page) => {
      await page.evaluate(async (animals) => {
        const card = Object.assign(document.createElement("div"), { id: "together" });
        card.style.cssText = "position: relative; width: 1000px; height: 480px";
        const pictures = animals.map(([id, left, top, width]) => {
          const picture = new Image();
          picture.src = `assets/fish/${id}.webp`;
          picture.style.cssText = `position: absolute; left: ${left}%; top: ${top}%; width: ${width}%`;
          return picture;
        });
        card.append(...pictures);
        document.querySelector(".browse").before(card);
        await Promise.all(pictures.map((picture) => picture.decode()));
      }, TOGETHER);
    },
    icon: {
      target: "#icon",
      prepare: (page) =>
        page.evaluate(async () => {
          const picture = Object.assign(new Image(), { id: "icon", src: "assets/fish/clownfish.webp" });
          picture.style.cssText = "display: block; width: 480px";
          document.querySelector("#together").replaceWith(picture);
          await picture.decode();
        }),
    },
  },
});
