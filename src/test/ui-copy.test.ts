import {describe, expect, it} from "vitest";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import {UI_COPY} from "@/lib/mekong/ui-copy";
import {words} from "@/lib/mekong/content";
const vietnamese = /[ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĐđĨĩŨũƠơƯưẠ-ỹ]/;
function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry => entry.isDirectory() ? sourceFiles(path.join(directory,entry.name)) : entry.name.endsWith(".tsx") ? [path.join(directory,entry.name)] : []);
}
describe("bilingual interface dictionary", () => {
  it("keeps every English and Vietnamese key paired", () => {
    expect(Object.keys(UI_COPY.en).sort()).toEqual(Object.keys(UI_COPY.vi).sort());
    expect(Object.keys(words.en).sort()).toEqual(Object.keys(words.vi).sort());
  });
  it("keeps Vietnamese interface literals out of components and routes", () => {
    const files = [...sourceFiles("src/components"),...sourceFiles("src/routes")];
    expect(files.length).toBeGreaterThan(100);
    const violations: string[] = [];
    for (const file of files) {
      const source = ts.createSourceFile(file,fs.readFileSync(file,"utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
      const inspect = (node: ts.Node) => {
        if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) || ts.isJsxText(node)) && vietnamese.test(node.text)) violations.push(`${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line+1}`);
        ts.forEachChild(node,inspect);
      };
      inspect(source);
    }
    expect(violations).toEqual([]);
  });
});