import { RuleTester } from 'eslint';
import svelteParser from 'svelte-eslint-parser';
import { describe, it } from 'vitest';
import rule from './scoped-styles.ts';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const component = (css: string) => ({ filename: 'Page.svelte', code: `<style>${css}</style>` });
const invalid = (css: string) => ({ ...component(css), errors: [{ messageId: 'unscoped' }] });

new RuleTester({ languageOptions: { parser: svelteParser } }).run('scoped-styles', rule, {
	valid: [
		{ filename: 'src/routes/+layout.svelte', code: "<script>import '../app.css';</script>" },
		{ filename: 'Post.svelte', code: "<script>import theme from './code.css?url';</script>" },
		component('.title { color: inherit }'),
		component('.content :global(p), :global(.from-home) h1 { margin: 0 }'),
		component(':where(main) > :global(.entry) { display: grid }'),
		component('.list { @media (width > 600px) { & :global(.row) { display: grid } } }'),
		component('.item:global(.active) :global(img) { opacity: 1 }')
	],
	invalid: [
		{
			filename: 'Page.svelte',
			code: "<script>import './career.css';</script>",
			errors: [{ messageId: 'import' }]
		},
		{
			filename: 'Page.svelte',
			code: "<script>import('./late.css');</script>",
			errors: [{ messageId: 'import' }]
		},
		invalid(':global(.career) { min-height: 100vh }'),
		invalid('.title, :global(.entry):hover { color: inherit }'),
		invalid('@media (width > 600px) { :global(.image)::after { opacity: 1 } }'),
		invalid(':global { .entry { display: grid } }'),
		invalid(':where(.local, :global(.outside)) { margin: 0 }'),
		invalid('html:root { margin: 0 }'),
		invalid(':global .entry { display: grid }'),
		invalid(':root { --color: inherit }'),
		{ ...component('@import "./career.css";'), errors: [{ messageId: 'import' }] }
	]
});
