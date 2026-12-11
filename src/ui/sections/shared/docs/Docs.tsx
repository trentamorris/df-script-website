import React from "react";
import type { TestSuiteInfo, TypeDefinitionItem, TypeTreeNode } from "../../../../types";
import { GITHUB_REPO_URL } from "../../../../constants";
import { CodeBlock, ArticleCanvas, ThreadTree } from "../../../elements";
import { formatExampleCode } from "../../../../utils/codeFormatter";
import { useLayout } from "../../../../hooks/useLayout";
import type { ArticleNavSection, ThreadTreeNode } from "../../../elements";
import type { DocsProps } from "./types";

function combineSteps(steps: any[], formattedCodes?: string[]): string {
  return steps
    .map((step: any, idx: number) => {
      if (typeof step !== "object" || step === null) return String(step);
      const code = formattedCodes ? formattedCodes[idx] : step.code;
      return step.output ? `${code}\n/*\n${step.output}\n*/` : code;
    })
    .join("\n\n");
}

function ExampleCodeBlock({ example }: { example: any }) {
  const steps = React.useMemo(() => (Array.isArray(example) ? example : [example]), [example]);
  const [combined, setCombined] = React.useState<string>(() => combineSteps(steps));

  React.useEffect(() => {
    let cancelled = false;
    Promise.all(
      steps.map((step: any) =>
        typeof step === "object" && step !== null && step.code
          ? formatExampleCode(step.code)
          : Promise.resolve(String(step))
      )
    ).then((formattedCodes) => {
      if (!cancelled) {
        setCombined(combineSteps(steps, formattedCodes));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [steps]);

  return <CodeBlock code={combined} format={false} className="text-[#dcdcdc] whitespace-pre" />;
}

const TEST_TABS = [
  { key: "test", label: "Runtime Tests", subtitle: "Unit & edge-case suite" },
  { key: "test-d", label: "Type Tests", subtitle: "Compile-time type checks" },
  { key: "bench", label: "Benchmarks", subtitle: "Performance comparisons" },
] as const;

const RESOURCE_CARD_CLASS =
  "group flex flex-col justify-between gap-2.5 p-4 min-h-[84px] rounded-xl bg-surface hover:bg-white/10 transition-colors";

interface ResourceCardData {
  key: string;
  href: string;
  title: string;
  arrow: string;
  external: boolean;
  body: React.ReactNode;
}

function _buildResourceCards(
  tests: Record<string, TestSuiteInfo> | undefined,
  githubUrl: string | undefined,
  isMobile: boolean
): ResourceCardData[] {
  const cards: ResourceCardData[] = [];

  for (let i = 0; i < TEST_TABS.length; i++) {
    const tab = TEST_TABS[i];
    const suite = tests?.[tab.key];
    if (!suite || suite.count <= 0) continue;
    cards.push({
      key: tab.key,
      href: suite.githubUrl,
      title: tab.label,
      arrow: "↗",
      external: true,
      body: (
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono text-lg font-semibold text-white">
            {suite.count}{" "}
            <span className="text-[11px] font-normal text-zinc-400">{suite.count === 1 ? "case" : "cases"}</span>
          </span>
          <span className="text-[11px] text-zinc-500">{tab.subtitle}</span>
        </div>
      ),
    });
  }

  if (githubUrl) {
    cards.push({
      key: "source",
      href: githubUrl,
      title: "View Source",
      arrow: "↗",
      external: true,
      body: <span className="text-[11px] text-zinc-500">Inspect implementation on GitHub</span>,
    });
  }

  if (!isMobile) {
    cards.push({
      key: "notebook",
      href: "/notebook",
      title: "Interactive Notebook",
      arrow: "→",
      external: false,
      body: <span className="text-[11px] text-zinc-500">Run df-script live in your browser</span>,
    });
  }

  return cards;
}

function ResourcesSection({
  tests,
  githubUrl,
  isMobile,
}: {
  tests?: Record<string, TestSuiteInfo>;
  githubUrl?: string;
  isMobile: boolean;
}) {
  const cards = _buildResourceCards(tests, githubUrl, isMobile);
  if (cards.length === 0) return null;

  const lastIdx = cards.length - 1;
  const stretchLast = !isMobile && cards.length % 2 === 1;

  return (
    <section id="resources" className="flex flex-col gap-3 scroll-mt-6">
      <h2 className="text-xs font-semibold tracking-widest text-[#ffffff] uppercase font-outfit">
        Resources
      </h2>
      <div className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
        {cards.map((card, idx) => (
          <a
            key={card.key}
            href={card.href}
            {...(card.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`${RESOURCE_CARD_CLASS}${stretchLast && idx === lastIdx ? " col-span-2" : ""}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-200 group-hover:text-white transition-colors">
                {card.title}
              </span>
              <span className="text-xs text-zinc-500 group-hover:text-zinc-300 transition-colors">{card.arrow}</span>
            </div>
            {card.body}
          </a>
        ))}
      </div>
    </section>
  );
}

const getTypeBadgeClass = (typeStr: string): string => {
  const name = typeStr.toLowerCase();
  if (name.includes("int") || name.includes("uint")) return "text-zinc-300 bg-surface-badge";
  if (name.includes("float") || name.includes("decimal")) return "text-zinc-300 bg-surface-badge";
  if (name.includes("utf8") || name.includes("string")) return "text-zinc-300 bg-surface-badge";
  if (name.includes("bool")) return "text-zinc-300 bg-surface-badge";
  if (name.includes("date") || name.includes("time")) return "text-zinc-300 bg-surface-badge";
  return "text-[#8c8c8c] bg-surface-badge";
};

function _buildTypeThreadNodes(
  entries: [string, TypeTreeNode][],
  typesMap: Record<string, TypeDefinitionItem>,
  activeVersion: string,
  depth = 0,
  parentPath = ""
): ThreadTreeNode<TypeTreeNode>[] {
  return entries.map(([nodeName, node]) => {
    const nodePath = parentPath ? `${parentPath}.${nodeName}` : nodeName;
    const cleanType = (node.type || "").replace(/[<>[\]?]/g, " ").trim().split(/\s+/)[0];
    const typeDef = cleanType ? typesMap[cleanType] : undefined;
    const childEntries = node.properties ? Object.entries(node.properties) : [];
    const hasChildren = childEntries.length > 0;

    const isInterface = Boolean(
      hasChildren ||
      (typeDef?.signature &&
        (typeDef.signature.trim().startsWith("export interface") ||
          typeDef.signature.trim().startsWith("interface")))
    );
    const badgeLetter = depth === 0 ? (isInterface ? "I" : "T") : isInterface ? "I" : "P";
    const badgeTitle =
      depth === 0
        ? isInterface
          ? "Interface / Object Parameter"
          : "Type Parameter"
        : isInterface
          ? "Nested Object Property"
          : "Property";

    const baseName = node.variadic ? `...${nodeName}` : nodeName;
    const displayName = node.optional && !baseName.endsWith("?") ? `${baseName}?` : baseName;

    const displayedType = node.resolvedType || node.type;
    const hasDifferentOriginalType = Boolean(node.resolvedType && node.type && node.resolvedType !== node.type);

    return {
      id: nodePath,
      label: displayName,
      badge: badgeLetter,
      badgeTitle,
      data: node,
      headerMeta: (
        <>
          {displayedType && (
            <span
              title={hasDifferentOriginalType ? `Alias for: ${node.type}` : undefined}
              className={`text-[11px] rounded-md px-2 py-0.5 font-medium ${getTypeBadgeClass(displayedType)}`}
            >
              {displayedType}
            </span>
          )}
          {node.default !== undefined && (
            <span className="text-[10px] text-zinc-400 bg-white/[0.04] rounded-md px-1.5 py-0.5 font-medium">
              default: {node.default}
            </span>
          )}
        </>
      ),
      body: node.desc ? (
        <div className="pt-1 pb-1.5 flex flex-col gap-1.5 pl-0.5">
          <p className="text-[13px] text-zinc-300 leading-relaxed">{node.desc}</p>
        </div>
      ) : undefined,
      children: hasChildren
        ? _buildTypeThreadNodes(childEntries, typesMap, activeVersion, depth + 1, nodePath)
        : undefined,
    };
  });
}

export function Docs({ op, activeVersion, typesMap = {} }: DocsProps) {
  const { isMobile } = useLayout();
  const typeTreeNodes = React.useMemo(() => {
    if (!op || !op.typeTree) return [];
    return _buildTypeThreadNodes(Object.entries(op.typeTree), typesMap, activeVersion);
  }, [op, typesMap, activeVersion]);

  const displayedSignature = op?.signatureDetailed || op?.signature;

  const sections = React.useMemo<ArticleNavSection[]>(() => {
    if (!op) return [];
    const items: ArticleNavSection[] = [];
    items.push({ id: "overview", title: "Overview", level: 2 });
    if (op.desc) items.push({ id: "description", title: "Description", level: 2 });
    if (displayedSignature) items.push({ id: "signature", title: "Signature", level: 2 });
    if (typeTreeNodes.length > 0) items.push({ id: "parameters", title: "Parameters", level: 2 });
    if (op.syntax) items.push({ id: "syntax", title: "Syntax", level: 2 });
    if (op.examples && op.examples.length > 0) {
      items.push({ id: "examples", title: "Examples", level: 2 });
      if (op.examples.length > 1) {
        op.examples.forEach((ex: any, exIdx: number) => {
          items.push({
            id: `example-${exIdx}`,
            title: ex.title || `Example ${exIdx + 1}`,
            level: 3
          });
        });
      }
    }
    if (_buildResourceCards(op.tests, op.githubUrl, isMobile).length > 0) {
      items.push({ id: "resources", title: "Resources", level: 2 });
    }
    return items;
  }, [op, displayedSignature, typeTreeNodes, isMobile]);

  if (!op) {
    return (
      <ArticleCanvas showToc={false}>
        <div className="h-full flex flex-col items-center justify-center text-center gap-2.5 py-24 select-none">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
            API Reference
          </span>
          <h1 className="text-lg font-medium text-zinc-100 tracking-tight font-outfit">
            Operation Not Found
          </h1>
          <p className="text-xs text-zinc-500 max-w-xs leading-relaxed">
            Select an operation from the explorer to view its documentation.
          </p>
        </div>
      </ArticleCanvas>
    );
  }

  const opName = op.callExpression || op.name || "";
  let fullPath = "";
  let importStatement = `import {$df} from "df-script"`;

  if (op.category === "DataFrame") {
    fullPath = `df${opName}`;
  } else if (op.category === "Function") {
    fullPath = opName.startsWith("$df.") ? opName : `$df.${opName}`;
  } else if (op.category === "ColumnExpression") {
    if (opName.startsWith("$df.")) {
      fullPath = opName;
    } else if (opName.startsWith("col") || opName.startsWith("all")) {
      fullPath = `$df.${opName}`;
    } else if (opName.startsWith(".")) {
      fullPath = `$df.col(<column_name>)${opName}`;
    } else {
      fullPath = `$df.${opName}`;
    }
  } else if (op.category === "DataType") {
    fullPath = `$df.DataType.${opName}`;
  } else if (op.category === "Exception") {
    fullPath = opName;
    importStatement = `import {${opName} } from "df-script"`;
  }

  const combinedExamples = op.examples ? op.examples.join("\n\n") : "";

  const header = (
    <div id="overview" className="flex flex-col gap-2.5 pb-2 min-w-0 scroll-mt-6">
      <div className="flex items-center min-w-0">
        {op.filePath ? (
          <a
            href={`${GITHUB_REPO_URL}/blob/${activeVersion}/src/${op.filePath}${op.lineStart ? `#L${op.lineStart}` : ""}`}
            target="_blank"
            rel="noreferrer"
            className="group min-w-0 max-w-full transition-colors"
            title={`View source in src/${op.filePath}`}
          >
            <h1 className="text-xl md:text-2xl font-bold tracking-normal text-[#ffffff] group-hover:text-indigo-400 transition-colors break-all">
              {fullPath}
            </h1>
          </a>
        ) : (
          <h1 className="text-xl md:text-2xl font-bold tracking-normal text-[#ffffff] break-all min-w-0 max-w-full">
            {fullPath}
          </h1>
        )}
      </div>
      <div className="flex items-center gap-2.5 text-[10px] text-[#6c6c6c] select-none uppercase tracking-wider font-medium">
        <span>df-script API REFERENCE</span>
        <span className="px-2 py-0.5 rounded-md text-[9px] text-zinc-400 uppercase bg-surface select-none shrink-0 tracking-normal font-medium">
          {op.category}
        </span>
      </div>
    </div>
  );

  return (
    <ArticleCanvas
      sections={sections}
      showToc={sections.length > 0}
      hasActiveDocOp={true}
      headerSlot={header}
    >
      {/* Description */}
      {op.desc && (
        <section id="description" className="flex flex-col gap-3 scroll-mt-6">
          <h2 className="text-xs font-semibold tracking-widest text-[#ffffff] uppercase font-outfit">
            Description
          </h2>
          <p className="text-[13px] leading-relaxed text-[#9c9c9c]">{op.desc}</p>
        </section>
      )}

      {/* Signature */}
      {displayedSignature && (
        <section id="signature" className="flex flex-col gap-3 scroll-mt-6">
          <h2 className="text-xs font-semibold tracking-widest text-[#ffffff] uppercase font-outfit">
            Signature
          </h2>
          <CodeBlock code={displayedSignature} format={false} className="text-[#dcdcdc] whitespace-pre" />
        </section>
      )}

      {/* Parameters (YouTube comment style tree) */}
      {typeTreeNodes.length > 0 && (
        <section id="parameters" className="flex flex-col gap-3 scroll-mt-6">
          <h2 className="text-xs font-semibold tracking-widest text-[#ffffff] uppercase font-outfit">
            Parameters
          </h2>
          <ThreadTree
            nodes={typeTreeNodes}
            defaultExpandedAll={true}
          />
        </section>
      )}

      {/* Syntax */}
      {op.syntax && (
        <section id="syntax" className="flex flex-col gap-3 scroll-mt-6">
          <h2 className="text-xs font-semibold tracking-widest text-[#ffffff] uppercase font-outfit">
            Syntax
          </h2>
          <CodeBlock code={op.syntax} className="text-indigo-300 whitespace-pre" />
        </section>
      )}

      {/* Examples */}
      {op.examples && op.examples.length > 0 && (
        <section id="examples" className="flex flex-col gap-4 scroll-mt-6">
          <h2 className="text-xs font-semibold tracking-widest text-[#ffffff] uppercase font-outfit">
            Examples
          </h2>
          {op.examples.map((ex: any, exIdx: number) => (
            <div key={exIdx} id={`example-${exIdx}`} className="scroll-mt-6">
              <ExampleCodeBlock example={ex} />
            </div>
          ))}
        </section>
      )}

      {/* Resources: tests, benchmarks, source, notebook */}
      <ResourcesSection tests={op.tests} githubUrl={op.githubUrl} isMobile={isMobile} />
    </ArticleCanvas>
  );
}
