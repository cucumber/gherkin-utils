// This file is DEPRECATED - use ./walkGherkinDocument instead
import type {
  Background,
  Comment,
  Feature,
  GherkinDocument,
  Location,
  Rule,
  Scenario,
  Step,
  Tag,
} from '@cucumber/messages'
import { groupByBlock } from './GherkinDocumentUtil.js'

class CommentBlock {
  start: Location
  finish: Location
  comments: Comment[]

  static groupByCommentBlock(comments: Comment[]): CommentBlock[] {
    const blocks = groupByBlock(comments, (comment: Comment) => comment.location)
    return blocks.map((block) => {
      const start = block[0].location
      const end = block[block.length - 1].location
      return { start, end, block }
    })
  }
}

export class GherkinDocumentWalker<Context, Output> {
  private readonly handler: Handler<Context, Output>

  constructor(handler: Handler<Context, Output>) {
    this.handler = handler
  }

  public walkGherkinDocument(gherkinDocument: GherkinDocument, consumer: Consumer) {
    const context = this.handler.createContext(consumer)
    const remainingComments = CommentBlock.groupByCommentBlock(gherkinDocument.comments)
    this.handler.startGherkinDocument(context, gherkinDocument)
    this.handler.handleGherkinDocument(context, gherkinDocument)
    if (gherkinDocument.feature) {
      this.walkFeature(context, gherkinDocument.feature, remainingComments)
    }
    for (const comment of remainingComments) {
      this.walkDetachedComment(context, comment)
    }
    this.handler.finishGherkinDocument(context, gherkinDocument)
  }

  private walkFeature(_context: Context, _feature: Feature, _remainingComments: CommentBlock[]) {}

  private walkDetachedComment(context: Context, block: CommentBlock) {
    const comments = block.comments
    this.handler.startDetachedComments(context, comments)
    this.handler.handleDetachedComments(context, comments)
    this.handler.finishDetachedComment(context, comments)
  }
}

export interface Handler<Context, Output> {
  createContext(output: Output): Context

  startGherkinDocument(context: Context, gherkinDocument: GherkinDocument)

  finishGherkinDocument(context: Context, gherkinDocument: GherkinDocument)

  handleGherkinDocument(context: Context, gherkinDocument: GherkinDocument)

  startFeature(context: Context, feature: Feature)

  handleFeature(context: Context, feature: Feature)

  finishFeature(context: Context, feature: Feature)

  startLanguage(context: Context, language: string)

  handleLanguage(context: Context, language: string)

  finishLanguage(context: Context, language: string)

  startDescription(context: Context, description: string)

  handleDescription(context: Context, description: string)

  finishDescription(context: Context, description: string)

  startRule(context: Context, rule: Rule)

  handleRule(context: Context, rule: Rule)

  finishRule(context: Context, rule: Rule)

  startBackground(context: Context, background: Background)

  handleBackground(context: Context, background: Background)

  finishBackground(context: Context, background: Background)

  startScenario(context: Context, scenario: Scenario)

  handleScenario(context: Context, scenario: Scenario)

  finishScenario(context: Context, scenario: Scenario)

  startStep(context: Context, step: Step)

  handleStep(context: Context, step: Step)

  finishStep(context: Context, step: Step)

  startExamples(context: Context, examples: Examples)

  handleExamples(context: Context, examples: Examples)

  finishExamples(context: Context, examples: Examples)

  startExamplesTableRow(context: Context, tableRow: TableRow)

  handleExamplesTableRow(context: Context, tableRow: TableRow)

  finishExamplesTableRow(context: Context, tableRow: TableRow)

  startDataTable(context: Context, dataTable: DataTable)

  handleDataTable(context: Context, dataTable: DataTable)

  finishDataTable(context: Context, dataTable: DataTable)

  startDataTableRow(context: Context, tableRow: TableRow)

  handleDataTableRow(context: Context, tableRow: TableRow)

  finishDataTableRow(context: Context, tableRow: TableRow)

  startDocString(context: Context, docString: DocString)

  handleDocString(context: Context, docString: DocString)

  finishDocString(context: Context, docString: DocString)

  startTags(context: Context, tags: Tag[])

  handleTags(context: Context, tags: Tag[])

  finishTags(context: Context, tags: Tag[])

  startDetachedComments(context: Context, comments: Comment[])

  handleDetachedComments(context: Context, comments: Comment[])

  finishDetachedComment(context: Context, comments: Comment[])

  startComments(context: Context, comments: Comment[])

  handleComments(context: Context, comments: Comment[])

  finishComments(context: Context, comments: Comment[])
}
