// The felt recipe: pillowy inner shading (light upper left, shadow lower right,
// a soft dark rim all round), a raised-surface light pass, a small specular
// glint, a fine shadow line just inside the edge, and two-tone grain. The edge
// itself is left crisp: fuzzing it made her outline look rough at desktop size.
import { n } from './svg.mjs';

// `shadow` tints the shading and the line, `shine` the light, `grainInk` the
// dark flecks (as three shares of red, green and blue). The filter reaches
// `margin` of the shape's box past each side; a stroked shape's box leaves its
// stroke out, so a thin one needs a wider margin.
// `relief` controls the strength of the broad light-and-shadow pass; `gloss`
// controls the tight highlight where the rounded surface catches the light.
export function felt(id, {
  blur = 9, lift = 5, shadow = '#b02d61', shadowAlpha = 0.42, shine = '#fff6ea', shineAlpha = 0.42, rim = 0.22,
  grain = 0.7, grainInk = [0.6, 0.3, 0.16], seed = 3, lite = 0.05, dark = 0.04, line = 0.62, margin = 0.1,
  relief = 0.24, gloss = 0.2,
} = {}) {
  return `<filter id="${id}" x="${n(-100 * margin)}%" y="${n(-100 * margin)}%" width="${n(100 + 200 * margin)}%" height="${n(100 + 200 * margin)}%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/>
<feOffset in="soft" dx="${n(-lift * 0.8)}" dy="${n(-lift)}" result="up"/>
<feComposite in="SourceGraphic" in2="up" operator="out" result="lowEdge"/>
<feFlood flood-color="${shadow}" flood-opacity="${shadowAlpha}"/>
<feComposite in2="lowEdge" operator="in" result="shade"/>
<feOffset in="soft" dx="${n(lift * 0.6)}" dy="${n(lift * 0.8)}" result="down"/>
<feComposite in="SourceGraphic" in2="down" operator="out" result="highEdge"/>
<feFlood flood-color="${shine}" flood-opacity="${shineAlpha}"/>
<feComposite in2="highEdge" operator="in" result="shine"/>
<feGaussianBlur in="SourceGraphic" stdDeviation="${n(blur * 0.45)}" result="tight"/>
<feComposite in="SourceGraphic" in2="tight" operator="out" result="edge"/>
<feFlood flood-color="${shadow}" flood-opacity="${rim}"/>
<feComposite in2="edge" operator="in" result="rimShade"/>
<feTurbulence type="fractalNoise" baseFrequency="${grain}" numOctaves="3" seed="${seed + 7}" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.98  0 0 ${n(lite * 7)} 0 ${n(-lite * 4.1)}" result="hi"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 ${grainInk[0]}  0 0 0 0 ${grainInk[1]}  0 0 0 0 ${grainInk[2]}  0 ${n(-dark * 7)} 0 0 ${n(dark * 3)}" result="lo"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="${n(Math.max(0.9, blur * 0.22))}" result="bump"/>
<feDiffuseLighting in="bump" surfaceScale="5" diffuseConstant="0.8" lighting-color="#fff" result="reliefLight"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>
<feComponentTransfer in="reliefLight" result="reliefTone"><feFuncR type="linear" slope="${relief}" intercept="${n(1 - relief)}"/><feFuncG type="linear" slope="${relief}" intercept="${n(1 - relief)}"/><feFuncB type="linear" slope="${relief}" intercept="${n(1 - relief)}"/></feComponentTransfer>
<feComposite in="reliefTone" in2="SourceAlpha" operator="in" result="reliefShape"/>
<feBlend in="SourceGraphic" in2="reliefShape" mode="multiply" result="lit"/>
<feSpecularLighting in="bump" surfaceScale="5" specularConstant="${gloss}" specularExponent="18" lighting-color="#fff" result="specular"><feDistantLight azimuth="225" elevation="52"/></feSpecularLighting>
<feComposite in="specular" in2="SourceAlpha" operator="in" result="specularShape"/>
${line ? `<feGaussianBlur in="SourceGraphic" stdDeviation="1" result="thin"/><feComposite in="SourceGraphic" in2="thin" operator="out" result="band"/>
<feComponentTransfer in="band" result="band2"><feFuncA type="linear" slope="2.1" intercept="-0.06"/></feComponentTransfer>
<feFlood flood-color="${shadow}" flood-opacity="${line}"/><feComposite in2="band2" operator="in" result="fineLine"/>
` : ''}<feMerge result="tex"><feMergeNode in="lit"/><feMergeNode in="rimShade"/><feMergeNode in="shade"/><feMergeNode in="shine"/><feMergeNode in="hi"/><feMergeNode in="lo"/>${line ? '<feMergeNode in="fineLine"/>' : ''}</feMerge>
<feBlend in="tex" in2="specularShape" mode="screen" result="glossed"/>
<feComposite in="glossed" in2="SourceGraphic" operator="in"/>
</filter>`;
}
