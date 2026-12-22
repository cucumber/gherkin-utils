import type {
  Background,
  Comment,
  DataTable,
  DocString,
  Examples,
  Feature,
  FeatureChild,
  GherkinDocument,
  Location,
  Rule,
  RuleChild,
  Scenario,
  Step,
  TableRow,
  Tag,
} from '@cucumber/messages'
import {
  type CommentBlock,
  groupByBlock,
  groupByCommentBlock,
  startOf,
} from './GherkinDocumentUtil.js'

export class GherkinDocumentWalker<Context, Output> {
  private readonly handler: Handler<Context, Output>

  constructor(handler: Handler<Context, Output>) {
    this.handler = handler
  }

  public walkGherkinDocument(gherkinDocument: GherkinDocument, consumer: Output) {
    const context = this.handler.createContext(consumer)
    const remainingComments = groupByCommentBlock(gherkinDocument.comments)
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

  private walkFeature(context: Context, feature: Feature, remainingComments: CommentBlock[]) {
    this.walkDetachedCommentsUpTo(context, remainingComments, startOf(feature))
    this.handler.startFeature(context, feature)
    this.walkFeatureLanguage(context, feature)
    this.walkTags(context, feature.tags, remainingComments)
    this.walkCommentsUpto(context, remainingComments, feature.location)
    this.handler.handleFeature(context, feature)
    this.walkDescription(context, feature.description)
    this.walkFeatureChildren(context, feature, remainingComments)
    this.handler.finishFeature(context, feature)
  }

  private walkFeatureLanguage(context: Context, feature: Feature) {
    const language = feature.language
    this.handler.startLanguage(context, language)
    this.handler.handleLanguage(context, language)
    this.handler.finishLanguage(context, language)
  }

  private walkDescription(context: Context, description: string) {
    // Descriptions are empty when not provided
    if (description.length === 0) {
      return
    }
    this.handler.startDescription(context, description)
    this.handler.handleDescription(context, description)
    this.handler.finishDescription(context, description)
  }

  private walkFeatureChildren(
    context: Context,
    feature: Feature,
    remainingComments: CommentBlock[]
  ) {
    feature.children.forEach((featureChild) => {
      this.walkFeatureChild(context, featureChild, remainingComments)
    })
  }

  private walkFeatureChild(
    context: Context,
    child: FeatureChild,
    remainingComments: CommentBlock[]
  ) {
    if (child.rule) {
      this.walkRule(context, child.rule, remainingComments)
    }
    if (child.background) {
      this.walkBackground(context, child.background, remainingComments)
    }
    if (child.scenario) {
      this.walkScenario(context, child.scenario, remainingComments)
    }
  }

  private walkRule(context: Context, rule: Rule, remainingComments: CommentBlock[]) {
    this.walkDetachedCommentsUpTo(context, remainingComments, startOf(rule))
    this.handler.startRule(context, rule)
    this.walkTags(context, rule.tags, remainingComments)
    this.walkCommentsUpto(context, remainingComments, rule.location)
    this.handler.handleRule(context, rule)
    this.walkDescription(context, rule.description)
    this.walkRuleChildren(context, rule, remainingComments)
    this.handler.finishRule(context, rule)
  }

  private walkRuleChildren(context: Context, rule: Rule, remainingComments: CommentBlock[]) {
    rule.children.forEach((featureChild) => {
      this.walkRuleChild(context, featureChild, remainingComments)
    })
  }

  private walkRuleChild(context: Context, child: RuleChild, remainingComments: CommentBlock[]) {
    if (child.background) {
      this.walkBackground(context, child.background, remainingComments)
    }
    if (child.scenario) {
      this.walkScenario(context, child.scenario, remainingComments)
    }
  }

  private walkBackground(
    context: Context,
    background: Background,
    remainingComments: CommentBlock[]
  ) {
    this.walkDetachedCommentsUpTo(context, remainingComments, startOf(background))
    this.handler.startBackground(context, background)
    this.walkCommentsUpto(context, remainingComments, background.location)
    this.handler.handleBackground(context, background)
    this.walkDescription(context, background.description)
    this.walkSteps(context, background.steps, remainingComments)
    this.handler.finishBackground(context, background)
  }

  private walkScenario(context: Context, scenario: Scenario, remainingComments: CommentBlock[]) {
    this.walkDetachedCommentsUpTo(context, remainingComments, startOf(scenario))
    this.handler.startScenario(context, scenario)
    this.walkTags(context, scenario.tags, remainingComments)
    this.walkCommentsUpto(context, remainingComments, scenario.location)
    this.handler.handleScenario(context, scenario)
    this.walkDescription(context, scenario.description)
    this.walkSteps(context, scenario.steps, remainingComments)
    this.walkScenarioExamples(context, scenario, remainingComments)
    this.handler.finishScenario(context, scenario)
  }

  private walkSteps(
    context: Context,
    steps: ReadonlyArray<Step>,
    remainingComments: CommentBlock[]
  ) {
    steps.forEach((step) => {
      this.walkStep(context, step, remainingComments)
    })
  }

  private walkStep(context: Context, step: Step, remainingComments: CommentBlock[]) {
    this.walkDetachedCommentsUpTo(context, remainingComments, startOf(step))
    this.handler.startStep(context, step)
    this.walkCommentsUpto(context, remainingComments, step.location)
    this.handler.handleStep(context, step)
    this.walkStepArguments(context, step, remainingComments)
    this.handler.finishStep(context, step)
  }

  private walkStepArguments(context: Context, step: Step, remainingComments: CommentBlock[]) {
    const dataTable = step.dataTable
    const docString = step.docString

    var dataTableLocation = dataTable?.location.line ?? -1
    var docStringLocation = docString?.location.line ?? -1

    if (dataTableLocation < docStringLocation) {
      if (dataTable) {
        this.walkDataTable(context, dataTable, remainingComments)
      }
      if (docString) {
        this.walkDocString(context, docString, remainingComments)
      }
    } else {
      if (docString) {
        this.walkDocString(context, docString, remainingComments)
      }
      if (dataTable) {
        this.walkDataTable(context, dataTable, remainingComments)
      }
    }
  }

  private walkDataTable(context: Context, dataTable: DataTable, remainingComments: CommentBlock[]) {
    this.walkDetachedCommentsUpTo(context, remainingComments, startOf(dataTable))
    this.handler.startDataTable(context, dataTable)
    this.walkCommentsUpto(context, remainingComments, dataTable.location)
    this.handler.handleDataTable(context, dataTable)
    this.walkDataTableRows(context, dataTable, remainingComments)
    this.handler.finishDataTable(context, dataTable)
  }

  private walkDataTableRows(
    context: Context,
    dataTable: DataTable,
    remainingComments: CommentBlock[]
  ) {
    dataTable.rows.forEach((tableRow) => {
      this.walkDatTableRow(context, tableRow, remainingComments)
    })
  }

  private walkDatTableRow(context: Context, tableRow: TableRow, remainingComments: CommentBlock[]) {
    this.walkCommentsUpto(context, remainingComments, tableRow.location)
    this.handler.startDataTableRow(context, tableRow)
    this.handler.handleDataTableRow(context, tableRow)
    this.handler.finishDataTableRow(context, tableRow)
  }

  private walkDocString(context: Context, docString: DocString, remainingComments: CommentBlock[]) {
    this.walkDetachedCommentsUpTo(context, remainingComments, startOf(docString))
    this.handler.startDocString(context, docString)
    this.walkCommentsUpto(context, remainingComments, docString.location)
    this.handler.handleDocString(context, docString)
    this.handler.finishDocString(context, docString)
  }

  private walkScenarioExamples(
    context: Context,
    scenario: Scenario,
    remainingComments: CommentBlock[]
  ) {
    scenario.examples.forEach((examples) => {
      this.walkDetachedCommentsUpTo(context, remainingComments, startOf(examples))
      this.handler.startExamples(context, examples)
      this.walkTags(context, examples.tags, remainingComments)
      this.walkCommentsUpto(context, remainingComments, examples.location)
      this.handler.handleExamples(context, examples)
      this.walkDescription(context, examples.description)

      if (examples.tableHeader) {
        this.walkExampleTableRow(context, examples.tableHeader, remainingComments)
        examples.tableBody.forEach((bodyRow) => {
          this.walkExampleTableRow(context, bodyRow, remainingComments)
        })
      }
      this.handler.finishExamples(context, examples)
    })
  }

  private walkExampleTableRow(
    context: Context,
    tableRow: TableRow,
    remainingComments: CommentBlock[]
  ) {
    this.walkDetachedCommentsUpTo(context, remainingComments, tableRow.location)
    this.handler.startExamplesTableRow(context, tableRow)
    this.walkCommentsUpto(context, remainingComments, tableRow.location)
    this.handler.handleExamplesTableRow(context, tableRow)
    this.handler.finishExamplesTableRow(context, tableRow)
  }

  private walkTags(context: Context, tags: ReadonlyArray<Tag>, remainingComments: CommentBlock[]) {
    if (tags.length === 0) {
      return
    }
    this.walkDetachedCommentsUpTo(context, remainingComments, tags[0].location)
    this.handler.startTags(context, tags)
    groupByBlock(tags, (tag: Tag) => tag.location).forEach((block) => {
      var location = block[0].location
      this.walkCommentsUpto(context, remainingComments, location)
      this.handler.handleTags(context, block)
    })
    this.handler.finishTags(context, tags)
  }

  private walkCommentsUpto(context: Context, remainingComments: CommentBlock[], upTo: Location) {
    const upToLine = upTo.line
    while (remainingComments.length > 0) {
      const commentBlock = remainingComments[0]
      if (commentBlock.start.line < upToLine) {
        remainingComments.shift()
        this.walkComment(context, commentBlock)
      } else {
        return
      }
    }
  }

  private walkComment(context: Context, block: CommentBlock) {
    var comments = block.comments
    this.handler.startComments(context, comments)
    this.handler.handleComments(context, comments)
    this.handler.finishComments(context, comments)
  }

  private walkDetachedCommentsUpTo(
    context: Context,
    remainingComments: CommentBlock[],
    upTo: Location
  ) {
    // A comment is detached if it is not above the current line.
    const upToLine = upTo.line - 1
    while (remainingComments.length > 0) {
      const commentBlock = remainingComments[0]
      if (commentBlock.finish.line < upToLine) {
        remainingComments.shift()
        this.walkDetachedComment(context, commentBlock)
      } else {
        return
      }
    }
  }

  private walkDetachedComment(context: Context, block: CommentBlock) {
    const comments = block.comments
    this.handler.startDetachedComments(context, comments)
    this.handler.handleDetachedComments(context, comments)
    this.handler.finishDetachedComment(context, comments)
  }
}

export interface Handler<Context, Output> {
  createContext(output: Output): Context

  startGherkinDocument(context: Context, gherkinDocument: GherkinDocument): void

  finishGherkinDocument(context: Context, gherkinDocument: GherkinDocument): void

  handleGherkinDocument(context: Context, gherkinDocument: GherkinDocument): void

  startFeature(context: Context, feature: Feature): void

  handleFeature(context: Context, feature: Feature): void

  finishFeature(context: Context, feature: Feature): void

  startLanguage(context: Context, language: string): void

  handleLanguage(context: Context, language: string): void

  finishLanguage(context: Context, language: string): void

  startDescription(context: Context, description: string): void

  handleDescription(context: Context, description: string): void

  finishDescription(context: Context, description: string): void

  startRule(context: Context, rule: Rule): void

  handleRule(context: Context, rule: Rule): void

  finishRule(context: Context, rule: Rule): void

  startBackground(context: Context, background: Background): void

  handleBackground(context: Context, background: Background): void

  finishBackground(context: Context, background: Background): void

  startScenario(context: Context, scenario: Scenario): void

  handleScenario(context: Context, scenario: Scenario): void

  finishScenario(context: Context, scenario: Scenario): void

  startStep(context: Context, step: Step): void

  handleStep(context: Context, step: Step): void

  finishStep(context: Context, step: Step): void

  startExamples(context: Context, examples: Examples): void

  handleExamples(context: Context, examples: Examples): void

  finishExamples(context: Context, examples: Examples): void

  startExamplesTableRow(context: Context, tableRow: TableRow): void

  handleExamplesTableRow(context: Context, tableRow: TableRow): void

  finishExamplesTableRow(context: Context, tableRow: TableRow): void

  startDataTable(context: Context, dataTable: DataTable): void

  handleDataTable(context: Context, dataTable: DataTable): void

  finishDataTable(context: Context, dataTable: DataTable): void

  startDataTableRow(context: Context, tableRow: TableRow): void

  handleDataTableRow(context: Context, tableRow: TableRow): void

  finishDataTableRow(context: Context, tableRow: TableRow): void

  startDocString(context: Context, docString: DocString): void

  handleDocString(context: Context, docString: DocString): void

  finishDocString(context: Context, docString: DocString): void

  startTags(context: Context, tags: ReadonlyArray<Tag>): void

  handleTags(context: Context, tags: ReadonlyArray<Tag>): void

  finishTags(context: Context, tags: ReadonlyArray<Tag>): void

  startDetachedComments(context: Context, comments: ReadonlyArray<Comment>): void

  handleDetachedComments(context: Context, comments: ReadonlyArray<Comment>): void

  finishDetachedComment(context: Context, comments: ReadonlyArray<Comment>): void

  startComments(context: Context, comments: ReadonlyArray<Comment>): void

  handleComments(context: Context, comments: ReadonlyArray<Comment>): void

  finishComments(context: Context, comments: ReadonlyArray<Comment>): void
}
