// The three typefaces, self-hosted through @fontsource (SIL Open Font License).
//   UnifrakturMaguntia — blackletter, titles and act cards only
//   IM Fell English    — headings, place names, labels
//   EB Garamond        — dialogue and longer text

import '@fontsource/unifrakturmaguntia/400.css'
import '@fontsource/im-fell-english/400.css'
import '@fontsource/im-fell-english/400-italic.css'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/400-italic.css'

export const FONT = {
  title: '"UnifrakturMaguntia", serif',
  heading: '"IM Fell English", serif',
  body: '"EB Garamond", serif',
}

// The canvas does not wait for web fonts, so load them before the first draw.
export async function loadFonts() {
  await Promise.all([
    document.fonts.load(`64px ${FONT.title}`),
    document.fonts.load(`24px ${FONT.heading}`),
    document.fonts.load(`italic 24px ${FONT.heading}`),
    document.fonts.load(`20px ${FONT.body}`),
    document.fonts.load(`italic 20px ${FONT.body}`),
  ])
}
