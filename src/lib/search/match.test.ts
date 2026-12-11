import { describe, expect, test } from "bun:test";
import { search, type SearchEntry } from "./match";

const entries: SearchEntry[] = [
  { kind: "component", title: "ButtonGroup", text: "Joins related buttons into one segmented control.", meta: "Actions & feedback", url: "/docs/components/ButtonGroup" },
  { kind: "component", title: "VirtualList", text: "Renders only visible rows.", meta: "Data display", url: "/docs/components/VirtualList" },
  { kind: "component", title: "Button", text: "The primary action control, with variants and sizes.", meta: "Actions & feedback", url: "/docs/components/Button" },
  { kind: "component", title: "List", text: "A simple, non-virtual list where every item stays mounted.", meta: "Data display", url: "/docs/components/List" },
  { kind: "component", title: "DatePicker", text: "A button that opens a Calendar popup.", meta: "Inputs & forms", url: "/docs/components/DatePicker" },
  { kind: "guide", title: "Testing", text: "Testing Library–style tests on the WebAssembly runtime.", url: "/docs/testing" },
  { kind: "section", title: "Image snapshots", text: "Testing", url: "/docs/testing#snapshots" },
];

const titles = (query: string) => search(entries, query).map((group) => [group.label, group.hits.map((hit) => hit.entry.title)]);

describe("search", () => {
  test("an exact name comes first, then names starting with the query, then text matches", () => {
    expect(titles("button")).toEqual([["Components", ["Button", "ButtonGroup", "DatePicker"]]]);
    expect(titles("list")).toEqual([["Components", ["List", "VirtualList"]]]);
  });

  test("groups are ordered by their best hit", () => {
    expect(titles("test")).toEqual([
      ["Guides", ["Testing"]],
      ["Sections", ["Image snapshots"]],
    ]);
  });

  test("word initials and spaced words match a name, with the matched letters marked", () => {
    const [initials] = search(entries, "dp");
    expect(initials?.hits[0]?.entry.title).toBe("DatePicker");
    expect(initials?.hits[0]?.titleMarks).toEqual([0, 4]);
    expect(titles("date picker")[0]).toEqual(["Components", ["DatePicker"]]);
  });

  test("query words can be split between a section and its page", () => {
    const [group] = search(entries, "testing snap");
    expect(group?.hits.map((hit) => [hit.entry.title, hit.titleMarks, hit.textMarks])).toEqual([["Image snapshots", [6, 7, 8, 9], [0, 1, 2, 3, 4, 5, 6]]]);
  });

  test("a single letter only matches at the start of a word in a name", () => {
    expect(titles("u")).toEqual([]);
    expect(titles("v")).toEqual([["Components", ["VirtualList"]]]);
  });
});
