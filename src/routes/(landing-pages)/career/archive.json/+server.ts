import { json } from '@sveltejs/kit';
import { loadPulls, loadParasail } from '#lib/server/career/archive.ts';

// The next build resumes from just the public fields displayed on the site.
export const prerender = true;
export async function GET() {
	const [pulls, parasail] = await Promise.all([loadPulls(), loadParasail()]);
	return json({ pulls, parasail });
}
