/**
 * The site's own ESLint plugin for keeping styles inside the design system. Its rules read the
 * token files named in `settings.design.tokenFiles` (`primitivesFile` is the one holding raw values)
 * and check `.svelte` style blocks and `.css` files.
 */
import noPrimitiveColor from './rules/no-primitive-color.ts';
import noRawColor from './rules/no-raw-color.ts';
import noRawLength from './rules/no-raw-length.ts';
import noUnknownToken from './rules/no-unknown-token.ts';
import scopedStyles from './rules/scoped-styles.ts';
import tokenTiers from './rules/token-tiers.ts';

export default {
	meta: { name: 'design' },
	rules: {
		'no-primitive-color': noPrimitiveColor,
		'no-raw-color': noRawColor,
		'no-raw-length': noRawLength,
		'no-unknown-token': noUnknownToken,
		'scoped-styles': scopedStyles,
		'token-tiers': tokenTiers
	}
};
