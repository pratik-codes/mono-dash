/** Open one URL. In the new-tab-replacement context "same tab" navigates this tab away. */
export function openUrl(url: string, newTab = true) {
  if (newTab) chrome.tabs.create({ url, active: true })
  else location.assign(url)
}

/** Open many URLs as tabs; the first one is focused. */
export function openAll(urls: string[]) {
  urls.forEach((url, i) => chrome.tabs.create({ url, active: i === 0 }))
}
