import type { Location } from '@cucumber/messages'

export function groupByBlock<T>(elements: T[], location: (T) => Location): T[][] {
  if (elements.length === 0) {
    return []
  }
  const blocks = []

  let currentBlockStartIndex = 0
  let currentLine = location(elements[0]).line

  const size = elements.length
  for (let i = 0; i < size; i++) {
    const candidate = location(elements[i]).line
    if (currentLine < candidate - 1) {
      blocks.push(elements.slice(currentBlockStartIndex, i))
      currentBlockStartIndex = i
    }
    currentLine = candidate
  }
  blocks.push(elements.slice(currentBlockStartIndex, size))
  return blocks
}
