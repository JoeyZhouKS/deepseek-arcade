const override = new URLSearchParams(location.search).get('lang')
const browserLanguage = navigator.languages?.[0] || navigator.language
export const isEnglish = override === 'en' || (override !== 'zh' && !/^zh(?:-|$)/i.test(browserLanguage))

export function tr(chinese: string, english: string) {
  return isEnglish ? english : chinese
}

export function localizeShell() {
  document.documentElement.lang = tr('zh-CN', 'en')

  if (isEnglish) {
    for (const node of document.querySelectorAll<HTMLElement>('[data-en]')) {
      node.textContent = node.dataset.en!
    }
    for (const node of document.querySelectorAll<HTMLElement>('[data-en-label]')) {
      node.setAttribute('aria-label', node.dataset.enLabel!)
    }
  }

  const languageLink = document.querySelector<HTMLAnchorElement>('#language-switch')!
  const target = new URL(location.href)
  target.searchParams.set('lang', tr('en', 'zh'))
  languageLink.href = target.href
  languageLink.lang = languageLink.hreflang = tr('en', 'zh-CN')
}
