import fs from 'node:fs'
import path from 'node:path'

import { expect } from 'chai'
import { globbySync } from 'globby'
import { GherkinDocumentWalker, type Handler } from '../src/GherkinDocumentWalker.js'

import parse from './parse.js'

function _normalizeEol(value: string) {
  return value.replaceAll(/\r\n/g, '\n')
}

class Context {
  private readonly consumer: (line: string) => void
  private depth: int = 0

  constructor(consumer: (line: string) => void) {
    this.consumer = consumer
  }

  log() {
    const caller = this.caller()
    if (caller.startsWith('finish')) {
      this.depth--
    }
    this.consumer(' '.repeat(this.depth) + caller)
    if (caller.startsWith('start')) {
      this.depth++
    }
  }

  caller() {
    try {
      throw new Error()
    } catch (e) {
      const stackLines = e.stack.split('\n')
      const callerLine = stackLines[3].trim()
      return callerLine.split(' ')[1].split('.')[1]
    }
  }
}

class LoggingHandler implements Handler<Context, (line: string) => void> {
  createContext(output: (line: string) => void): Context {
    return new Context(output)
  }

  finishBackground(context: Context, _background: Background) {
    context.log()
  }

  finishComments(context: Context, _comments: Comment[]) {
    context.log()
  }

  finishDataTable(context: Context, _dataTable: DataTable) {
    context.log()
  }

  finishDataTableRow(context: Context, _tableRow: TableRow) {
    context.log()
  }

  finishDescription(context: Context, _description: string) {
    context.log()
  }

  finishDetachedComment(context: Context, _comments: Comment[]) {
    context.log()
  }

  finishDocString(context: Context, _docString: DocString) {
    context.log()
  }

  finishExamples(context: Context, _examples: Examples) {
    context.log()
  }

  finishExamplesTableRow(context: Context, _tableRow: TableRow) {
    context.log()
  }

  finishFeature(context: Context, _feature: Feature) {
    context.log()
  }

  finishGherkinDocument(context: Context, _gherkinDocument: GherkinDocument) {
    context.log()
  }

  finishLanguage(context: Context, _language: string) {
    context.log()
  }

  finishRule(context: Context, _rule: Rule) {
    context.log()
  }

  finishScenario(context: Context, _scenario: Scenario) {
    context.log()
  }

  finishStep(context: Context, _step: Step) {
    context.log()
  }

  finishTags(context: Context, _tags: Tag[]) {
    context.log()
  }

  handleBackground(context: Context, _background: Background) {
    context.log()
  }

  handleComments(context: Context, _comments: Comment[]) {
    context.log()
  }

  handleDataTable(context: Context, _dataTable: DataTable) {
    context.log()
  }

  handleDataTableRow(context: Context, _tableRow: TableRow) {
    context.log()
  }

  handleDescription(context: Context, _description: string) {
    context.log()
  }

  handleDetachedComments(context: Context, _comments: Comment[]) {
    context.log()
  }

  handleDocString(context: Context, _docString: DocString) {
    context.log()
  }

  handleExamples(context: Context, _examples: Examples) {
    context.log()
  }

  handleExamplesTableRow(context: Context, _tableRow: TableRow) {
    context.log()
  }

  handleFeature(context: Context, _feature: Feature) {
    context.log()
  }

  handleGherkinDocument(context: Context, _gherkinDocument: GherkinDocument) {
    context.log()
  }

  handleLanguage(context: Context, _language: string) {
    context.log()
  }

  handleRule(context: Context, _rule: Rule) {
    context.log()
  }

  handleScenario(context: Context, _scenario: Scenario) {
    context.log()
  }

  handleStep(context: Context, _step: Step) {
    context.log()
  }

  handleTags(context: Context, _tags: Tag[]) {
    context.log()
  }

  startBackground(context: Context, _background: Background) {
    context.log()
  }

  startComments(context: Context, _comments: Comment[]) {
    context.log()
  }

  startDataTable(context: Context, _dataTable: DataTable) {
    context.log()
  }

  startDataTableRow(context: Context, _tableRow: TableRow) {
    context.log()
  }

  startDescription(context: Context, _description: string) {
    context.log()
  }

  startDetachedComments(context: Context, _comments: Comment[]) {
    context.log()
  }

  startDocString(context: Context, _docString: DocString) {
    context.log()
  }

  startExamples(context: Context, _examples: Examples) {
    context.log()
  }

  startExamplesTableRow(context: Context, _tableRow: TableRow) {
    context.log()
  }

  startFeature(context: Context, _feature: Feature) {
    context.log()
  }

  startGherkinDocument(context: Context, _gherkinDocument: GherkinDocument) {
    context.log()
  }

  startLanguage(context: Context, _language: string) {
    context.log()
  }

  startRule(context: Context, _rule: Rule) {
    context.log()
  }

  startScenario(context: Context, _scenario: Scenario) {
    context.log()
  }

  startStep(context: Context, _step: Step) {
    context.log()
  }

  startTags(context: Context, _tags: Tag[]) {
    context.log()
  }
}

describe('GherkinDocumentWalker', () => {
  function testcases(
    actualPath: string[],
    expectedPath: string[]
  ): ReadonlyArray<{ name: string; actualPath: string; expectedPath: string }> {
    const featureFiles = globbySync(`*.feature`, {
      cwd: path.join(import.meta.dirname, actualPath),
      absolute: true,
    })

    return featureFiles.map((actualPath) => {
      const basename = path.basename(actualPath)
      const [name] = basename.split('.')
      return {
        name,
        actualPath,
        expectedPath: path.join(import.meta.dirname, expectedPath, `${basename}.log`),
      }
    })
  }

  function format(featureFile: string): string[] {
    const featureFileContents = fs.readFileSync(featureFile, {
      encoding: 'utf-8',
    })

    const document = parse(featureFileContents)
    const loggingHandler = new LoggingHandler()

    const walker = new GherkinDocumentWalker(loggingHandler)
    const lines: string[] = []
    walker.walkGherkinDocument(document, (line) => lines.push(line))
    return lines
  }

  function test(testCase: { name: string; actualPath: string; expectedPath: string }) {
    const formatted = format(testCase.actualPath)
    const expectedOutput = fs.readFileSync(testCase.expectedPath, {
      encoding: 'utf-8',
    })
    // Remove trailing empty line
    const expected = expectedOutput.split(/\r?\n/).filter((line) => line.length > 0)
    expect(formatted).to.have.members(expected)
  }

  describe('GherkinUtils', () => {
    testcases(
      '../../testdata/gherkin-utils/src', //
      '../../testdata/gherkin-utils/expected'
    ).forEach((testCase) => {
      it(testCase.name, () => test(testCase))
    })
  })

  describe('CompatibilityKit', () => {
    testcases(
      '../../testdata/compatibility-kit/src',
      '../../testdata/compatibility-kit/expected'
    ).forEach((testCase) => {
      it(testCase.name, () => test(testCase))
    })
  })
})
