import type { MetadataRoute } from 'next';
export const dynamic = 'force-static';
export default (): MetadataRoute.Robots => ({ rules: { userAgent: '*', allow: '/', disallow: ['/admin/', '/checkout/', '/order/', '/account/'] }, sitemap: `${process.env.NEXT_PUBLIC_SITE}/sitemap.xml` });
