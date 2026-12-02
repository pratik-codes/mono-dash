import { importTree, type ImportNode } from '@/db/links'

type BookmarkNode = chrome.bookmarks.BookmarkTreeNode

const convert = (node: BookmarkNode): ImportNode =>
  node.url
    ? { title: node.title, url: node.url }
    : { title: node.title || 'Untitled', children: (node.children ?? []).map(convert) }

/** One-shot import of the user's Chrome bookmarks into a single "Chrome bookmarks" folder. */
export async function importChromeBookmarks() {
  const [root] = await chrome.bookmarks.getTree()
  const sections = (root?.children ?? []).map(convert)
  return importTree([{ title: 'Chrome bookmarks', children: sections }])
}
