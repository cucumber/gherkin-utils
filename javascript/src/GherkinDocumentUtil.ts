import type {
  Background,
  Comment,
  DataTable,
  Examples,
  Feature,
  Location,
  Rule,
  Scenario,
  Step,
} from '@cucumber/messages'

export class CommentBlock {
  start: Location
  finish: Location
  comments: ReadonlyArray<Comment>
}

export function groupByCommentBlock(comments: Comment[]): CommentBlock[] {
  const blocks = groupByBlock(comments, (comment: Comment) => comment.location)
  return blocks.map((block) => {
    const start = block[0].location
    const finish = block[block.length - 1].location
    return { start, finish, block }
  })
}

export function groupByBlock<T>(
  elements: ReadonlyArray<T>,
  location: (T) => Location
): ReadonlyArray<ReadonlyArray<T>> {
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

export function startOf(
  element: Feature | Rule | Background | Scenario | Examples | Step | DataTable
): Location {
  const locations = [element.location]
  if ('tags' in element) {
    locations.push(...element.tags.map((value) => value.location))
  }
  return locations.reduce((previousValue, currentValue) =>
    previousValue.line > currentValue.line ? currentValue : previousValue
  )
}
