import type { AtRule, Plugin, Rule } from 'postcss';

/**
 * Hover styles only for devices that can really hover (mouse, trackpad, pen).
 *
 * On phones a tap "sticks" the :hover state until you tap somewhere else, so a card stays lifted or a
 * button stays lit after you let go. This wraps every `:hover` selector that is not already inside a
 * hover media query in `@media (hover: hover)`. Selector lists are split, so `a:hover, a:focus-visible`
 * keeps its keyboard focus style everywhere. Press (:active) styles are untouched, so touch still gets
 * its feedback.
 */
export function hoverOnlyPointer(): Plugin {
  const insideHoverQuery = (rule: Rule) => {
    for (let p = rule.parent; p; p = p.parent) {
      if (p.type === 'atrule' && (p as AtRule).name === 'media' && /hover/.test((p as AtRule).params)) return true;
      if (p.type === 'atrule' && /keyframes$/.test((p as AtRule).name)) return true;
    }
    return false;
  };
  return {
    postcssPlugin: 'hover-only-pointer',
    Rule(rule, { AtRule }) {
      if (!rule.selector.includes(':hover') || insideHoverQuery(rule)) return;
      const hover = rule.selectors.filter((s) => s.includes(':hover'));
      const rest = rule.selectors.filter((s) => !s.includes(':hover'));
      const wrapped = rule.clone({ selectors: hover });
      const media = new AtRule({ name: 'media', params: '(hover: hover)' });
      media.append(wrapped);
      rule.after(media);
      if (rest.length) rule.selectors = rest;
      else rule.remove();
    },
  };
}
hoverOnlyPointer.postcss = true;
