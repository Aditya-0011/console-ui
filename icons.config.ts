import type { Plugin } from "vite";

const MODULE_ID = "virtual:lucide-aliases";
const RESOLVED_ID = `\0${MODULE_ID}`;

type IconModule = { __iconData?: { name?: string } };

export async function lucideAliases(): Promise<Record<string, string>> {
  const { dynamicIconImports, iconNames } =
    await import("lucide-react/dynamic");
  const entries = await Promise.all(
    iconNames.map(async (name) => {
      const icon = (await dynamicIconImports[name]()) as IconModule;
      const canonical = icon.__iconData?.name;
      if (!canonical) {
        throw new Error(`lucide-react icon "${name}" has no canonical name`);
      }
      return [name, canonical] as const;
    }),
  );
  return Object.fromEntries(
    entries
      .filter(([name, canonical]) => name !== canonical)
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

export function lucideAliasesPlugin(): Plugin {
  return {
    name: "lucide-aliases",
    resolveId(id) {
      return id === MODULE_ID ? RESOLVED_ID : undefined;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const aliases = await lucideAliases();
      return `export default Object.freeze(${JSON.stringify(aliases)});`;
    },
  };
}
