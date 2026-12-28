import ts from "typescript";
import { getFiles, ownerOf, type RegistryItem } from "@/lib/registry";

export type Prop = { name: string; type: string; fallback: string; required: boolean; text: string };

const tidy = (s: string) => s.replace(/\s+/g, " ").replace(/^\| /, "").trim();

/**
 * The properties of an item, read from its own TypeScript when the site is built. Nobody writes this list by hand, so
 * it can never say something the code does not do.
 */
export function propsOf(item: RegistryItem): Prop[] {
  if (ownerOf(item) === "templates") return [];
  const { code, path } = getFiles(item)[0];
  const file = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const types = new Map<string, ts.TypeNode | ts.InterfaceDeclaration>();
  const lists = new Map<string, string[]>();
  const makers: { name: string; fn: ts.SignatureDeclaration }[] = [];
  for (const s of file.statements) {
    if (ts.isTypeAliasDeclaration(s)) types.set(s.name.text, s.type);
    if (ts.isInterfaceDeclaration(s)) types.set(s.name.text, s);
    if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) {
      let value = d.initializer;
      while (value && (ts.isAsExpression(value) || ts.isSatisfiesExpression(value))) value = value.expression;
      if (value && ts.isObjectLiteralExpression(value)) lists.set(d.name.getText(file), value.properties.flatMap((p) => (p.name && !ts.isComputedPropertyName(p.name) ? [p.name.text] : [])));
    }
    if (!ts.canHaveModifiers(s) || !ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isFunctionDeclaration(s) && s.name) makers.push({ name: s.name.text, fn: s });
    if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) makers.push({ name: d.name.text, fn: d.initializer });
  }
  const want = item.name.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  const param = (makers.find((m) => m.name === want) ?? makers.find((m) => /^[A-Z]/.test(m.name)))?.fn.parameters[0];
  if (!param?.type) return [];

  const fallbacks = new Map<string, string>();
  if (ts.isObjectBindingPattern(param.name)) for (const e of param.name.elements) if (e.initializer) fallbacks.set((e.propertyName ?? e.name).getText(file), tidy(e.initializer.getText(file)));

  const members: ts.TypeElement[] = [];
  const collect = (t: ts.TypeNode | ts.InterfaceDeclaration) => {
    if (ts.isTypeLiteralNode(t) || ts.isInterfaceDeclaration(t)) members.push(...t.members);
    else if (ts.isIntersectionTypeNode(t)) t.types.forEach(collect);
    else if (ts.isTypeReferenceNode(t)) {
      const own = types.get(t.typeName.getText(file));
      if (own) collect(own);
    }
  };
  collect(param.type);

  // A type the file names itself, such as Sleeve[], is written out once, so nobody has to open the code to fill it in.
  const choices = (s: string) => s.replace(/keyof typeof (\w+)/g, (all, list: string) => lists.get(list)?.map((k) => `"${k}"`).join(" | ") || all);
  const spell = (t: ts.TypeNode) => {
    const text = choices(tidy(t.getText(file))), name = text.match(/^(\w+)(\[\])?$/), own = name && types.get(name[1]);
    if (!own || ts.isInterfaceDeclaration(own)) return text;
    const full = choices(tidy(own.getText(file).replace(/\/\*\*[\s\S]*?\*\//g, "")));
    return `${full.includes(" | ") && name[2] ? `(${full})` : full}${name[2] ?? ""}`;
  };

  return members.flatMap((m) => {
    if (!ts.isPropertySignature(m) || !m.type) return [];
    const name = m.name.getText(file);
    const doc = ts.getJSDocCommentsAndTags(m).map((d) => (ts.isJSDoc(d) ? ts.getTextOfJSDocComment(d.comment) ?? "" : "")).join(" ");
    const known: Record<string, string> = { className: "Extra classes for the outer element.", children: "What goes inside." };
    const fallback = fallbacks.get(name) ?? "";
    return [{ name, type: spell(m.type), fallback: fallback.length > 48 ? "Built in" : fallback, required: !m.questionToken && !fallback, text: tidy(doc) || known[name] || "" }];
  });
}
