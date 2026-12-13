import {getMessage, checkNode, matches, normalize} from './utils'

export function toHaveTextContent(
  node,
  checkWith,
  options = {normalizeWhitespace: true},
) {
  checkNode(node, toHaveTextContent, this)

  const textContent = options.normalizeWhitespace
    ? normalize(node.textContent)
    : node.textContent.replace(/\u00a0/g, ' ') // Replace &nbsp; with normal spaces

  // Intl formatters can put non-breaking spaces in the expected string too.
  const expected =
    typeof checkWith === 'string'
      ? checkWith.replace(
          options.normalizeWhitespace ? /[\u00a0\u202f]/g : /\u00a0/g,
          ' ',
        )
      : checkWith

  const checkingWithEmptyString = textContent !== '' && checkWith === ''

  return {
    pass: !checkingWithEmptyString && matches(textContent, expected),
    message: () => {
      const to = this.isNot ? 'not to' : 'to'
      return getMessage(
        this,
        this.utils.matcherHint(
          `${this.isNot ? '.not' : ''}.toHaveTextContent`,
          'element',
          '',
        ),
        checkingWithEmptyString
          ? `Checking with empty string will always match, use .toBeEmptyDOMElement() instead`
          : `Expected element ${to} have text content`,
        checkWith,
        'Received',
        textContent,
      )
    },
  }
}
