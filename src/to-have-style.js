import pico from 'picocolors'
import {checkHtmlElement, parseCSS} from './utils'

function getStyleDeclaration(document, css) {
  const styles = {}

  // The next block is necessary to normalize colors
  const copy = document.createElement('div')
  Object.keys(css).forEach(property => {
    let value = css[property]

    copy.style[property] = value

    // Numbers are only valid on their own for unitless properties, so fall back
    // to pixels for the rest: `{fontSize: 12}` keeps meaning `12px`.
    if (copy.style[property] === '' && typeof value === 'number') {
      value = `${value}px`
      copy.style[property] = value
    }

    const normalized = copy.style[property]

    // The CSS engine drops values it cannot parse. Without this check the
    // expectation would be empty, and an empty value matches every element.
    if (normalized === '' && value !== '') {
      throw new Error(
        `toHaveStyle: ${property}: ${JSON.stringify(
          value,
        )} is not a valid CSS value`,
      )
    }

    styles[property] = normalized
  })

  return styles
}

function isSubset(styles, computedStyle) {
  return (
    !!Object.keys(styles).length &&
    Object.entries(styles).every(([prop, value]) => {
      // An empty expectation must never match, otherwise a value the CSS
      // engine dropped would silently pass against any element.
      if (value === '') return false

      const isCustomProperty = prop.startsWith('--')
      const spellingVariants = [prop]
      if (!isCustomProperty) spellingVariants.push(prop.toLowerCase())

      return spellingVariants.some(
        name =>
          computedStyle[name] === value ||
          computedStyle.getPropertyValue(name) === value,
      )
    })
  )
}

function printoutStyles(styles) {
  return Object.keys(styles)
    .sort()
    .map(prop => `${prop}: ${styles[prop]};`)
    .join('\n')
}

// Highlights only style rules that were expected but were not found in the
// received computed styles
function expectedDiff(diffFn, expected, computedStyles) {
  const received = Array.from(computedStyles)
    .filter(prop => expected[prop] !== undefined)
    .reduce(
      (obj, prop) =>
        Object.assign(obj, {[prop]: computedStyles.getPropertyValue(prop)}),
      {},
    )
  const diffOutput = diffFn(printoutStyles(expected), printoutStyles(received))
  // Remove the "+ Received" annotation because this is a one-way diff
  return diffOutput.replace(`${pico.red('+ Received')}\n`, '')
}

export function toHaveStyle(htmlElement, css) {
  checkHtmlElement(htmlElement, toHaveStyle, this)
  const parsedCSS =
    typeof css === 'object' ? css : parseCSS(css, toHaveStyle, this)
  const {getComputedStyle} = htmlElement.ownerDocument.defaultView

  const expected = getStyleDeclaration(htmlElement.ownerDocument, parsedCSS)
  const received = getComputedStyle(htmlElement)

  return {
    pass: isSubset(expected, received),
    message: () => {
      const matcher = `${this.isNot ? '.not' : ''}.toHaveStyle`
      return [
        this.utils.matcherHint(matcher, 'element', ''),
        expectedDiff(this.utils.diff, expected, received),
      ].join('\n\n')
    },
  }
}
