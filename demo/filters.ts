// The search box, the kinds above the animals, the filters and the sort. The address remembers them all.
import { ANIMALS, type Animal, search } from "../src/index.ts";
import { type Language, type Word, WORDS } from "./words.ts";

const fields = ["kind", "group", "size", "status"] as const;
type Field = (typeof fields)[number];
interface Choice {
  value: string;
  /** A word of the page, or the group's own two names. */
  label: Word | Record<Language, string>;
  fits(one: Animal): boolean;
}

const FLY = ["Birds", "Insects"];
export const kindOf = (one: Animal): "sea" | "fresh" | "air" | "land" => {
  if (one.water === "salt") return "sea";
  if (one.water !== "none") return "fresh";
  return FLY.includes(one.group.en) ? "air" : "land";
};
export const slug = (text: string): string => text.toLowerCase().replace(/[^a-z]+/g, "-");
const long = (one: Animal): number | undefined => one.facts.longest?.value;
const between = (value: string, label: Word, from: number, to: number): Choice => ({
  value,
  label,
  fits: (one) => (long(one) ?? -1) >= from && long(one)! < to,
});
const groups = [...new Map(ANIMALS.map((one) => [one.group.en, one.group])).values()];
const statuses = ["least concern", "near threatened", "vulnerable", "endangered", "critically endangered", "data deficient"] as const;
const choices: Record<Field, Choice[]> = {
  kind: (["sea", "fresh", "air", "land"] as const).map((kind) => ({ value: kind, label: kind, fits: (one) => kindOf(one) === kind })),
  group: groups.map((group) => ({ value: slug(group.en), label: group, fits: (one) => one.group.en === group.en })),
  size: [
    between("under10", "under10", 0, 10),
    between("10-50", "to50", 10, 50),
    between("50-200", "to200", 50, 200),
    between("over200", "over200", 200, Number.POSITIVE_INFINITY),
  ],
  status: statuses.map((status) => ({ value: slug(status), label: status, fits: (one) => one.facts.status?.value === status })),
};
const sorts = ["group", "name", "size"] as const;
const drawings: Record<string, string> = { all: "clownfish", sea: "greatwhite", fresh: "koi", air: "gull", land: "cat" };
const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const button = (): HTMLButtonElement => Object.assign(document.createElement("button"), { type: "button", className: "fam-button" });
export const nameOf = (one: Animal, lang: Language): string => (lang === "ja" && one.name.ja) || one.name.en;

export function filterBar(show: (matches: Animal[]) => void) {
  const find = byId<HTMLInputElement>("find");
  const filters = byId("filters");
  const panel = byId("filter-panel");
  const active = byId("active-filters");
  const reverse = byId("reverse");
  const selected: Record<Field, string> = { kind: "", group: "", size: "", status: "" };
  let sort: (typeof sorts)[number] = "group";
  let descending = false;
  let lang: Language = "en";
  const word = (key: Word): string => WORDS[lang][key];
  const labelOf = ({ label }: Choice): string => (typeof label === "string" ? word(label) : label[lang]);
  const chosen = (field: Field): Choice | undefined => choices[field].find((item) => item.value === selected[field]);

  function change(): void {
    const address = new URL(location.href);
    const order = `${descending ? "-" : ""}${sort}`;
    for (const [key, value] of Object.entries({ q: find.value, ...selected, sort: order === "group" ? "" : order })) {
      if (value) address.searchParams.set(key, value);
      else address.searchParams.delete(key);
    }
    history.replaceState(history.state, "", address);
    render();
  }

  const buttons = fields.flatMap((field) => {
    const any: Choice = { value: "", label: field === "kind" ? "all" : "any", fits: () => true };
    const items = [any, ...choices[field]].map((item) => {
      const control = button();
      const name = document.createElement("span");
      const count = document.createElement("span");
      control.dataset.value = item.value || "all";
      count.className = "choice-count";
      if (field === "kind") {
        const picture = document.querySelector(`#cards [data-value="${drawings[item.value || "all"]}"] .thumb`);
        if (picture) control.append(picture.cloneNode(true));
      }
      control.append(name, count);
      control.addEventListener("click", () => {
        selected[field] = item.value;
        change();
      });
      return { field, item, control, name, count };
    });
    byId(field).prepend(...items.map(({ control }) => control));
    return items;
  });
  const sortButtons = sorts.map((key) => {
    const control = byId("sort").querySelector<HTMLButtonElement>(`[data-value="${key}"]`)!;
    control.addEventListener("click", () => {
      sort = key;
      change();
    });
    return control;
  });
  reverse.addEventListener("click", () => {
    descending = !descending;
    change();
  });
  filters.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    filters.setAttribute("aria-expanded", String(!panel.hidden));
  });
  find.addEventListener("input", change);
  byId("clear-filters").addEventListener("click", () => {
    find.value = "";
    for (const field of fields) selected[field] = "";
    change();
    find.focus();
  });

  function chip(field: Field | "q", text: string): void {
    const remove = button();
    remove.textContent = `${text} ×`;
    remove.setAttribute(
      "aria-label",
      word("removeFilter").replace("{filter}", () => text),
    );
    remove.addEventListener("click", () => {
      if (field === "q") find.value = "";
      else selected[field] = "";
      change();
      (active.querySelector("button") ?? find).focus();
    });
    active.append(remove);
  }

  function sorted(list: Animal[]): Animal[] {
    const way = descending ? -1 : 1;
    if (sort === "group") return descending ? list.reverse() : list;
    if (sort === "name") return list.sort((a, b) => way * nameOf(a, lang).localeCompare(nameOf(b, lang), lang));
    // an animal whose length is not known comes last either way
    return list.sort((a, b) => Number(!long(a)) - Number(!long(b)) || way * ((long(a) ?? 0) - (long(b) ?? 0)));
  }

  function render(): void {
    active.replaceChildren();
    if (find.value.trim()) chip("q", find.value.trim());
    for (const field of fields) {
      const item = chosen(field);
      if (item) chip(field, labelOf(item));
    }
    const n = active.childElementCount;
    active.hidden = !n;
    filters.textContent = n ? `${word("filters")} (${n})` : word("filters");
    const found = search(find.value);
    const matches = (but?: Field): Animal[] =>
      found.filter((one) => fields.every((field) => field === but || (chosen(field)?.fits(one) ?? true)));
    const results = matches();
    for (const { field, item, control, name, count } of buttons) {
      const total = matches(field).filter((one) => item.fits(one)).length;
      name.textContent = labelOf(item);
      count.textContent = String(total);
      control.disabled = !total;
      control.setAttribute("aria-pressed", String(selected[field] === item.value));
    }
    for (const control of sortButtons) control.setAttribute("aria-pressed", String(control.dataset.value === sort));
    reverse.textContent = descending ? `↓ ${word("descending")}` : `↑ ${word("ascending")}`;
    reverse.setAttribute("aria-pressed", String(descending));
    byId("result-count").textContent = word("count").replace("{shown}", String(results.length)).replace("{total}", String(ANIMALS.length));
    byId("none").hidden = results.length > 0;
    show(sorted(results));
  }

  function restore(): void {
    const params = new URLSearchParams(location.search);
    const order = params.get("sort") ?? "";
    find.value = params.get("q") ?? "";
    for (const field of fields) {
      const value = params.get(field) ?? "";
      selected[field] = choices[field].some((item) => item.value === value) ? value : "";
    }
    sort = sorts.find((item) => item === order.replace("-", "")) ?? "group";
    descending = order.startsWith("-");
  }
  restore();
  return {
    restore() {
      restore();
      render();
    },
    language(next: Language) {
      lang = next;
      render();
    },
  };
}
