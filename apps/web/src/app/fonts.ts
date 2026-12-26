import localFont from 'next/font/local';
// Files come from the @fontsource-variable packages. Next preloads them and sizes the fallback to match, so text doesn't jump.
export const archivo = localFont({ src: '../../../../node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2', weight: '100 900', variable: '--archivo', adjustFontFallback: 'Arial', declarations: [{ prop: 'font-stretch', value: '62% 125%' }] });
export const league = localFont({ src: '../../../../node_modules/@fontsource-variable/league-gothic/files/league-gothic-latin-wdth-normal.woff2', weight: '400', variable: '--league', adjustFontFallback: 'Arial', declarations: [{ prop: 'font-stretch', value: '75% 100%' }] });
export const bodoni = localFont({ src: '../../../../node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-wght-italic.woff2', weight: '400 900', style: 'italic', variable: '--bodoni', adjustFontFallback: 'Times New Roman', preload: false });
