import { relative } from 'node:path';
import type { Rule } from 'eslint';
import type { parseForESLint } from 'svelte-eslint-parser';

type ModuleSource = Extract<Rule.Node, { type: 'ImportExpression' }>['source'];
type Services = Extract<ReturnType<typeof parseForESLint>['services'], { isSvelte: true }>;
type Selector = ReturnType<Services['getStyleSelectorAST']>['nodes'][number];

// A component can style rendered HTML or respond to a global ancestor. Either way,
// each selector needs a local element that Svelte can mark with the component hash.
function hasLocalElement(selector: Selector): boolean {
	// Svelte leaves the entire :root compound and everything following bare :global
	// unscoped. A tag or class there is not a local anchor.
	if (selector.nodes.some((node) => node.type === 'pseudo' && node.value === ':root')) return false;
	for (const node of selector.nodes) {
		if (node.type === 'pseudo' && node.value === ':global' && !node.nodes.length) return false;
		if (node.type === 'pseudo' && (node.value === ':is' || node.value === ':where')) {
			if (node.nodes.every(hasLocalElement)) return true;
		}
		if (['class', 'tag', 'id', 'attribute', 'universal'].includes(node.type)) return true;
	}
	return false;
}

const rule: Rule.RuleModule = {
	meta: {
		type: 'problem',
		schema: [],
		messages: {
			unscoped:
				'This selector can affect other pages after preloading. Anchor it to a local element, e.g. .content :global(p), or move site-wide styles to src/app.css.',
			import:
				'Imported CSS stays active after navigation. Use a scoped Svelte style block or import shared site styles once from src/app.css.'
		}
	},
	create(context) {
		const filename = relative(context.cwd, context.filename).replaceAll('\\', '/');
		function checkImport(source: ModuleSource | null | undefined) {
			if (source?.type !== 'Literal' || typeof source.value !== 'string') return;
			const path = source.value;
			// Vite returns strings for ?url and ?inline. Neither injects a stylesheet.
			if (!/\.css(?:$|\?)/i.test(path) || /\?(url|inline)$/.test(path)) return;
			if (filename === 'src/routes/+layout.svelte' && path === '../app.css') return;
			if (filename === 'src/lib/styles/fonts.ts' && path.startsWith('@fontsource/')) return;
			context.report({ node: source, messageId: 'import' });
		}
		const services = context.sourceCode.parserServices as Services | undefined;
		return {
			ImportDeclaration: (node) => checkImport(node.source),
			ImportExpression: (node) => checkImport(node.source),
			ExportNamedDeclaration: (node) => checkImport(node.source),
			ExportAllDeclaration: (node) => checkImport(node.source),
			'Program:exit'() {
				if (!services?.isSvelte) return;
				const style = services.getStyleContext();
				if (style.status !== 'success') return;
				style.sourceAst.walkAtRules(/^import$/i, (at) => {
					context.report({ loc: services.styleNodeLoc(at).start!, messageId: 'import' });
				});
				style.sourceAst.walkRules((rule) => {
					if (!/:(global|root)\b/.test(rule.selector)) return;
					// Nested rules inherit their parent's scope, even inside an @media block.
					let parent = rule.parent;
					while (parent?.type === 'atrule') parent = parent.parent;
					if (parent?.type === 'rule') return;
					for (const selector of services.getStyleSelectorAST(rule).nodes) {
						if (!hasLocalElement(selector)) {
							context.report({
								loc: services.styleSelectorNodeLoc(selector).start!,
								messageId: 'unscoped'
							});
						}
					}
				});
			}
		};
	}
};
export default rule;
